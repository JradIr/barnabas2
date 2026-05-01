from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import (
    User, PatientProfile, Service, Appointment,
    WaitingList, Billing, Payment, Notification, PasswordResetToken
)


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name',
            'full_name', 'role', 'is_staff', 'is_superuser',
            'is_profile_complete', 'created_at'
        ]

    def get_role(self, obj):
        return obj.role

    def get_full_name(self, obj):
        return obj.full_name


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        PatientProfile.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        user = authenticate(username=data['email'], password=data['password'])
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')
        data['user'] = user
        return data


class PatientProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = PatientProfile
        fields = '__all__'


class CompleteProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientProfile
        fields = [
            'date_of_birth', 'gender', 'phone', 'address',
            'allergies', 'medical_conditions', 'dental_issues',
            'emergency_contact_name', 'emergency_contact_phone', 'profile_picture'
        ]


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = '__all__'


class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()
    patient_email = serializers.SerializerMethodField()
    service_name = serializers.SerializerMethodField()
    service_duration = serializers.SerializerMethodField()
    service_price = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = '__all__'

    def get_patient_name(self, obj):
        return obj.patient.full_name

    def get_patient_email(self, obj):
        return obj.patient.email

    def get_service_name(self, obj):
        return obj.service.display_name

    def get_service_duration(self, obj):
        return obj.service.duration_minutes

    def get_service_price(self, obj):
        return str(obj.service.price)


class CreateAppointmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Appointment
        fields = ['service', 'appointment_date', 'start_time', 'notes']

    def validate(self, data):
        from datetime import datetime, time, timedelta
        service = data['service']
        appt_date = data['appointment_date']
        start = data['start_time']

        # Business hours
        clinic_open = time(9, 0)
        clinic_close = time(18, 0)

        if start < clinic_open or start >= clinic_close:
            raise serializers.ValidationError('Appointment must be within 9:00 AM - 6:00 PM.')

        # Calculate end time
        start_dt = datetime.combine(appt_date, start)
        end_dt = start_dt + timedelta(minutes=service.duration_minutes)
        end_time = end_dt.time()

        if end_time > clinic_close:
            raise serializers.ValidationError(
                f'Appointment ends at {end_time.strftime("%I:%M %p")}, which is past clinic hours (6:00 PM).'
            )

        # Check overlap
        overlapping = Appointment.objects.filter(
            appointment_date=appt_date,
            status__in=['pending', 'confirmed'],
        ).exclude(
            start_time__gte=end_time
        ).exclude(
            end_time__lte=start
        )

        if overlapping.exists():
            raise serializers.ValidationError('This time slot overlaps with an existing appointment.')

        data['end_time'] = end_time
        return data

    def create(self, validated_data):
        return Appointment.objects.create(**validated_data)


class WaitingListSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()
    patient_email = serializers.SerializerMethodField()
    service_name = serializers.SerializerMethodField()

    class Meta:
        model = WaitingList
        fields = '__all__'

    def get_patient_name(self, obj):
        return obj.patient.full_name

    def get_patient_email(self, obj):
        return obj.patient.email

    def get_service_name(self, obj):
        return obj.service.display_name


class BillingSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()
    service_name = serializers.SerializerMethodField()
    appointment_date = serializers.SerializerMethodField()
    payments = serializers.SerializerMethodField()

    class Meta:
        model = Billing
        fields = '__all__'

    def get_patient_name(self, obj):
        return obj.patient.full_name

    def get_service_name(self, obj):
        return obj.appointment.service.display_name

    def get_appointment_date(self, obj):
        return obj.appointment.appointment_date

    def get_payments(self, obj):
        return PaymentSerializer(obj.payments.all(), many=True).data


class PaymentSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = '__all__'

    def get_recorded_by_name(self, obj):
        if obj.recorded_by:
            return obj.recorded_by.full_name
        return None


class CreatePaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['billing', 'amount', 'payment_method', 'notes']

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than 0.')
        return value


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'


class CreateStaffSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'password']

    def create(self, validated_data):
        user = User.objects.create_user(
            **validated_data,
            is_staff=True,
            is_profile_complete=True
        )
        PatientProfile.objects.create(user=user)
        return user


class UpdateProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['first_name', 'last_name']


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)
    confirm_password = serializers.CharField(required=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match.'})
        return data


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.UUIDField()
    new_password = serializers.CharField(min_length=8)
    confirm_password = serializers.CharField()

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match.'})
        return data