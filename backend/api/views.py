from datetime import datetime, time, timedelta, date as date_type
from django.contrib.auth import logout
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from knox.models import AuthToken
from knox.views import LoginView as KnoxLoginView, LogoutView as KnoxLogoutView

from .models import (
    User, PatientProfile, Service, Appointment,
    WaitingList, Billing, Payment, Notification, PasswordResetToken
)
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer,
    PatientProfileSerializer, CompleteProfileSerializer,
    ServiceSerializer, AppointmentSerializer, CreateAppointmentSerializer,
    WaitingListSerializer, BillingSerializer, PaymentSerializer,
    CreatePaymentSerializer, NotificationSerializer,
    CreateStaffSerializer, UpdateProfileSerializer,
    ChangePasswordSerializer, ForgotPasswordSerializer, ResetPasswordSerializer
)
from .ai_service import get_waiting_list_recommendations, get_appointment_suggestions


# ─────────────────────────────────────────
# PERMISSIONS
# ─────────────────────────────────────────

class IsAdminOrReceptionist(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and (
            request.user.is_superuser or request.user.is_staff
        )

class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_superuser


# ─────────────────────────────────────────
# AUTH VIEWS
# ─────────────────────────────────────────

class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            _, token = AuthToken.objects.create(user)
            return Response({
                'user': UserSerializer(user).data,
                'token': token,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            # Block admin/staff from patient login
            if user.is_staff or user.is_superuser:
                return Response(
                    {'error': 'Please use the admin portal.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            _, token = AuthToken.objects.create(user)
            return Response({
                'user': UserSerializer(user).data,
                'token': token,
            })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            if not (user.is_staff or user.is_superuser):
                return Response(
                    {'error': 'Access denied. Admin only.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            _, token = AuthToken.objects.create(user)
            return Response({
                'user': UserSerializer(user).data,
                'token': token,
            })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LogoutView(KnoxLogoutView):
    permission_classes = [permissions.IsAuthenticated]


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


# ─────────────────────────────────────────
# PROFILE
# ─────────────────────────────────────────

class CompleteProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        profile, _ = PatientProfile.objects.get_or_create(user=request.user)
        serializer = CompleteProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            request.user.is_profile_complete = True
            request.user.save()
            return Response({
                'message': 'Profile completed.',
                'profile': serializer.data,
                'user': UserSerializer(request.user).data,
            })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        profile, _ = PatientProfile.objects.get_or_create(user=request.user)
        return Response(PatientProfileSerializer(profile).data)

    def patch(self, request):
        profile, _ = PatientProfile.objects.get_or_create(user=request.user)
        serializer = CompleteProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            # Also update first/last name from User model
            user_s = UpdateProfileSerializer(request.user, data=request.data, partial=True)
            if user_s.is_valid():
                user_s.save()
            return Response({'message': 'Profile updated.', 'profile': serializer.data})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.validated_data['old_password']):
                return Response(
                    {'error': 'Old password is incorrect.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({'message': 'Password changed successfully.'})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────
# PASSWORD RESET
# ─────────────────────────────────────────

class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            try:
                user = User.objects.get(email=email)
                token_obj = PasswordResetToken.objects.create(user=user)
                reset_link = f"{settings.FRONTEND_URL}/reset-password?token={token_obj.token}"
                send_mail(
                    subject='Barnabas Dental Clinic - Password Reset',
                    message=f'Hello {user.first_name},\n\nClick the link to reset your password:\n{reset_link}\n\nThis link expires in 1 hour.',
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[email],
                    fail_silently=True,
                )
            except User.DoesNotExist:
                pass
            return Response({'message': 'If that email exists, a reset link has been sent.'})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        if serializer.is_valid():
            try:
                token_obj = PasswordResetToken.objects.get(
                    token=serializer.validated_data['token']
                )
                if not token_obj.is_valid():
                    return Response(
                        {'error': 'Token is expired or already used.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                user = token_obj.user
                user.set_password(serializer.validated_data['new_password'])
                user.save()
                token_obj.is_used = True
                token_obj.save()
                return Response({'message': 'Password reset successfully.'})
            except PasswordResetToken.DoesNotExist:
                return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────
# SERVICES
# ─────────────────────────────────────────

class ServiceListView(generics.ListAPIView):
    queryset = Service.objects.filter(is_active=True)
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]


# ─────────────────────────────────────────
# AVAILABLE SLOTS
# ─────────────────────────────────────────

class AvailableSlotsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        date_str = request.query_params.get('date')
        service_id = request.query_params.get('service_id')

        if not date_str or not service_id:
            return Response({'error': 'date and service_id are required.'}, status=400)

        try:
            appt_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            service = Service.objects.get(id=service_id, is_active=True)
        except (ValueError, Service.DoesNotExist):
            return Response({'error': 'Invalid date or service.'}, status=400)

        if appt_date < date_type.today():
            return Response({'error': 'Cannot book in the past.'}, status=400)

        if appt_date.weekday() == 6:  # Sunday
            return Response({'slots': [], 'message': 'Clinic is closed on Sundays.'})

        # Generate all 30-min slots from 9:00 to 18:00
        clinic_open = time(9, 0)
        clinic_close = time(18, 0)
        slot_interval = 30  # minutes
        duration = service.duration_minutes

        all_slots = []
        current = datetime.combine(appt_date, clinic_open)
        end_of_day = datetime.combine(appt_date, clinic_close)

        while current + timedelta(minutes=duration) <= end_of_day:
            all_slots.append(current.time())
            current += timedelta(minutes=slot_interval)

        # Get booked appointments for that day
        booked = Appointment.objects.filter(
            appointment_date=appt_date,
            status__in=['pending', 'confirmed'],
        )

        available = []
        for slot in all_slots:
            slot_end = (datetime.combine(appt_date, slot) + timedelta(minutes=duration)).time()
            conflict = False
            for b in booked:
                # Check overlap
                if not (slot_end <= b.start_time or slot >= b.end_time):
                    conflict = True
                    break
            if not conflict:
                available.append({
                    'start_time': slot.strftime('%H:%M'),
                    'end_time': slot_end.strftime('%H:%M'),
                    'label': f"{slot.strftime('%I:%M %p')} - {slot_end.strftime('%I:%M %p')}",
                })

        return Response({'slots': available, 'date': date_str, 'service': service.display_name})


class CalendarSlotsView(APIView):
    """Returns day-level availability for a whole month for calendar display."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        year = int(request.query_params.get('year', date_type.today().year))
        month = int(request.query_params.get('month', date_type.today().month))

        import calendar
        num_days = calendar.monthrange(year, month)[1]
        result = {}

        for day in range(1, num_days + 1):
            d = date_type(year, month, day)
            if d.weekday() == 6:  # Sunday closed
                result[str(d)] = 'closed'
                continue
            booked_count = Appointment.objects.filter(
                appointment_date=d, status__in=['pending', 'confirmed']
            ).count()
            if booked_count >= 20:  # rough max slots
                result[str(d)] = 'full'
            elif booked_count > 10:
                result[str(d)] = 'limited'
            else:
                result[str(d)] = 'available'

        return Response(result)


# ─────────────────────────────────────────
# APPOINTMENTS
# ─────────────────────────────────────────

class AppointmentListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.is_staff or request.user.is_superuser:
            appts = Appointment.objects.all().select_related('patient', 'service')
        else:
            appts = Appointment.objects.filter(patient=request.user)
        serializer = AppointmentSerializer(appts, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = CreateAppointmentSerializer(data=request.data)
        if serializer.is_valid():
            appt = serializer.save(patient=request.user)
            # Create notification for admin
            Notification.objects.create(
                user=User.objects.filter(is_superuser=True).first(),
                title='New Appointment Request',
                message=f"{request.user.full_name} requested a {appt.service.display_name} appointment on {appt.appointment_date} at {appt.start_time.strftime('%I:%M %p')}.",
                notification_type='general',
                related_appointment=appt,
            )
            return Response(AppointmentSerializer(appt).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AppointmentDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self, pk, user):
        try:
            appt = Appointment.objects.get(pk=pk)
            if not (user.is_staff or user.is_superuser) and appt.patient != user:
                return None, Response({'error': 'Not authorized.'}, status=403)
            return appt, None
        except Appointment.DoesNotExist:
            return None, Response({'error': 'Not found.'}, status=404)

    def get(self, request, pk):
        appt, err = self.get_object(pk, request.user)
        if err:
            return err
        return Response(AppointmentSerializer(appt).data)

    def patch(self, request, pk):
        appt, err = self.get_object(pk, request.user)
        if err:
            return err

        # Admin can update status, notes
        if request.user.is_staff or request.user.is_superuser:
            new_status = request.data.get('status')
            admin_notes = request.data.get('admin_notes', appt.admin_notes)
            appt.admin_notes = admin_notes

            if new_status and new_status != appt.status:
                appt.status = new_status
                if new_status == 'confirmed':
                    appt.confirmed_by = request.user
                    appt.confirmed_at = timezone.now()
                    # Create billing
                    Billing.objects.get_or_create(
                        appointment=appt,
                        defaults={
                            'patient': appt.patient,
                            'total_amount': appt.service.price,
                            'amount_paid': 0,
                            'balance': appt.service.price,
                            'status': 'unpaid',
                        }
                    )
                    # Notify patient
                    Notification.objects.create(
                        user=appt.patient,
                        title='Appointment Confirmed!',
                        message=f"Your {appt.service.display_name} appointment on {appt.appointment_date} at {appt.start_time.strftime('%I:%M %p')} has been confirmed.",
                        notification_type='appointment_confirmed',
                        related_appointment=appt,
                    )
                    send_mail(
                        subject='Barnabas Dental Clinic - Appointment Confirmed',
                        message=f"Hello {appt.patient.first_name},\n\nYour {appt.service.display_name} appointment on {appt.appointment_date} at {appt.start_time.strftime('%I:%M %p')} has been confirmed.\n\nSee you soon!",
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[appt.patient.email],
                        fail_silently=True,
                    )
                elif new_status == 'cancelled':
                    Notification.objects.create(
                        user=appt.patient,
                        title='Appointment Cancelled',
                        message=f"Your {appt.service.display_name} appointment on {appt.appointment_date} has been cancelled.",
                        notification_type='appointment_cancelled',
                        related_appointment=appt,
                    )
            appt.save()
            return Response(AppointmentSerializer(appt).data)

        # Patient can only cancel their own pending appointment
        if appt.patient == request.user and request.data.get('status') == 'cancelled':
            if appt.status == 'pending':
                appt.status = 'cancelled'
                appt.save()
                return Response(AppointmentSerializer(appt).data)
            return Response({'error': 'Only pending appointments can be cancelled.'}, status=400)

        return Response({'error': 'Not authorized.'}, status=403)


# ─────────────────────────────────────────
# WAITING LIST
# ─────────────────────────────────────────

class WaitingListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.is_staff or request.user.is_superuser:
            entries = WaitingList.objects.filter(is_resolved=False).select_related('patient', 'service')
        else:
            entries = WaitingList.objects.filter(patient=request.user, is_resolved=False)
        return Response(WaitingListSerializer(entries, many=True).data)

    def post(self, request):
        service_id = request.data.get('service')
        preferred_date = request.data.get('preferred_date')
        notes = request.data.get('notes', '')

        try:
            service = Service.objects.get(id=service_id)
        except Service.DoesNotExist:
            return Response({'error': 'Invalid service.'}, status=400)

        entry = WaitingList.objects.create(
            patient=request.user,
            service=service,
            preferred_date=preferred_date,
            notes=notes,
        )
        return Response(WaitingListSerializer(entry).data, status=201)


class AIWaitingListRecommendationView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def get(self, request):
        available_date = request.query_params.get('date')
        service_id = request.query_params.get('service_id')

        try:
            service = Service.objects.get(id=service_id)
        except Service.DoesNotExist:
            return Response({'error': 'Invalid service.'}, status=400)

        entries = WaitingList.objects.filter(
            service=service, is_resolved=False
        ).select_related('patient')

        if not entries.exists():
            return Response({'recommendations': [], 'message': 'No patients on waiting list.'})

        ranked = get_waiting_list_recommendations(entries, available_date, service.display_name)

        # Attach scores to entries
        entry_map = {e.id: e for e in entries}
        result = []
        for r in ranked:
            entry = entry_map.get(r.get('id'))
            if entry:
                entry.ai_priority_score = r.get('score', 0)
                entry.ai_reasoning = r.get('reasoning', '')
                entry.save()
                s = WaitingListSerializer(entry).data
                s['ai_score'] = r.get('score', 0)
                s['ai_reasoning'] = r.get('reasoning', '')
                result.append(s)

        return Response({'recommendations': result})


# ─────────────────────────────────────────
# BILLING & PAYMENTS
# ─────────────────────────────────────────

class BillingListView(generics.ListAPIView):
    serializer_class = BillingSerializer
    permission_classes = [IsAdminOrReceptionist]

    def get_queryset(self):
        return Billing.objects.all().select_related('patient', 'appointment__service')


class BillingDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            billing = Billing.objects.get(pk=pk)
            if not (request.user.is_staff or request.user.is_superuser):
                if billing.patient != request.user:
                    return Response({'error': 'Not authorized.'}, status=403)
            return Response(BillingSerializer(billing).data)
        except Billing.DoesNotExist:
            return Response({'error': 'Not found.'}, status=404)


class AddPaymentView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def post(self, request):
        serializer = CreatePaymentSerializer(data=request.data)
        if serializer.is_valid():
            billing = serializer.validated_data['billing']
            amount = serializer.validated_data['amount']

            if amount > billing.balance:
                return Response(
                    {'error': f'Amount exceeds balance of ₱{billing.balance}.'},
                    status=400
                )

            payment = serializer.save(recorded_by=request.user)
            # Notify patient
            Notification.objects.create(
                user=billing.patient,
                title='Payment Recorded',
                message=f"A payment of ₱{amount} ({payment.payment_method}) has been recorded for your {billing.appointment.service.display_name} appointment.",
                notification_type='payment',
                related_appointment=billing.appointment,
            )
            return Response(PaymentSerializer(payment).data, status=201)
        return Response(serializer.errors, status=400)


class BillingReportView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def get(self, request):
        period = request.query_params.get('period', 'daily')
        today = date_type.today()

        if period == 'daily':
            start = today
        elif period == 'weekly':
            start = today - timedelta(days=today.weekday())
        elif period == 'monthly':
            start = today.replace(day=1)
        elif period == 'quarterly':
            quarter_start_month = ((today.month - 1) // 3) * 3 + 1
            start = today.replace(month=quarter_start_month, day=1)
        else:
            start = today

        billings = Billing.objects.filter(created_at__date__gte=start)
        total_revenue = sum(b.amount_paid for b in billings)
        total_billed = sum(b.total_amount for b in billings)
        total_balance = sum(b.balance for b in billings)

        return Response({
            'period': period,
            'start_date': str(start),
            'end_date': str(today),
            'total_billed': str(total_billed),
            'total_collected': str(total_revenue),
            'total_balance': str(total_balance),
            'billing_count': billings.count(),
            'billings': BillingSerializer(billings, many=True).data,
        })


# ─────────────────────────────────────────
# NOTIFICATIONS
# ─────────────────────────────────────────

class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(user=request.user)[:50]
        return Response(NotificationSerializer(notifications, many=True).data)


class MarkNotificationReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, user=request.user)
            notif.is_read = True
            notif.save()
            return Response({'message': 'Marked as read.'})
        except Notification.DoesNotExist:
            return Response({'error': 'Not found.'}, status=404)

    def delete(self, request, pk):
        Notification.objects.filter(user=request.user).update(is_read=True)
        return Response({'message': 'All marked as read.'})


# ─────────────────────────────────────────
# PATIENT RECORDS (Admin/Receptionist)
# ─────────────────────────────────────────

class PatientListView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def get(self, request):
        patients = User.objects.filter(is_staff=False, is_superuser=False)
        search = request.query_params.get('search', '')
        if search:
            patients = patients.filter(
                first_name__icontains=search
            ) | patients.filter(
                last_name__icontains=search
            ) | patients.filter(
                email__icontains=search
            )
        return Response(UserSerializer(patients, many=True).data)


class PatientDetailView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def get(self, request, pk):
        try:
            patient = User.objects.get(pk=pk, is_staff=False, is_superuser=False)
            profile, _ = PatientProfile.objects.get_or_create(user=patient)
            appointments = Appointment.objects.filter(patient=patient)
            billings = Billing.objects.filter(patient=patient)
            return Response({
                'user': UserSerializer(patient).data,
                'profile': PatientProfileSerializer(profile).data,
                'appointments': AppointmentSerializer(appointments, many=True).data,
                'billings': BillingSerializer(billings, many=True).data,
            })
        except User.DoesNotExist:
            return Response({'error': 'Patient not found.'}, status=404)


# ─────────────────────────────────────────
# STAFF MANAGEMENT (Admin only)
# ─────────────────────────────────────────

class StaffListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        staff = User.objects.filter(is_staff=True, is_superuser=False)
        return Response(UserSerializer(staff, many=True).data)

    def post(self, request):
        serializer = CreateStaffSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(UserSerializer(user).data, status=201)
        return Response(serializer.errors, status=400)


class StaffDetailView(APIView):
    permission_classes = [IsAdmin]

    def delete(self, request, pk):
        try:
            staff = User.objects.get(pk=pk, is_staff=True, is_superuser=False)
            staff.is_active = False
            staff.save()
            return Response({'message': 'Staff account deactivated.'})
        except User.DoesNotExist:
            return Response({'error': 'Not found.'}, status=404)

    def patch(self, request, pk):
        try:
            staff = User.objects.get(pk=pk, is_staff=True, is_superuser=False)
            # Toggle active
            staff.is_active = not staff.is_active
            staff.save()
            return Response(UserSerializer(staff).data)
        except User.DoesNotExist:
            return Response({'error': 'Not found.'}, status=404)


# ─────────────────────────────────────────
# DASHBOARD STATS
# ─────────────────────────────────────────

class DashboardStatsView(APIView):
    permission_classes = [IsAdminOrReceptionist]

    def get(self, request):
        today = date_type.today()
        return Response({
            'total_patients': User.objects.filter(is_staff=False, is_superuser=False).count(),
            'todays_appointments': Appointment.objects.filter(appointment_date=today).count(),
            'pending_appointments': Appointment.objects.filter(status='pending').count(),
            'confirmed_today': Appointment.objects.filter(appointment_date=today, status='confirmed').count(),
            'waiting_list_count': WaitingList.objects.filter(is_resolved=False).count(),
            'unpaid_billings': Billing.objects.filter(status__in=['unpaid', 'partial']).count(),
            'total_revenue_today': str(
                sum(
                    p.amount for p in Payment.objects.filter(payment_date__date=today)
                )
            ),
        })