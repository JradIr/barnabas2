from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, PatientProfile, Service, Appointment,
    WaitingList, Billing, Payment, Notification, PasswordResetToken
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'first_name', 'last_name', 'role', 'is_active', 'is_profile_complete']
    list_filter = ['is_staff', 'is_superuser', 'is_active']
    search_fields = ['email', 'first_name', 'last_name']
    ordering = ['email']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'is_profile_complete')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'password1', 'password2', 'is_staff', 'is_superuser'),
        }),
    )


@admin.register(PatientProfile)
class PatientProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'phone', 'gender', 'date_of_birth']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['display_name', 'duration_minutes', 'price', 'is_active']


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ['patient', 'service', 'appointment_date', 'start_time', 'end_time', 'status']
    list_filter = ['status', 'appointment_date']
    search_fields = ['patient__email', 'patient__first_name']
    date_hierarchy = 'appointment_date'


@admin.register(WaitingList)
class WaitingListAdmin(admin.ModelAdmin):
    list_display = ['patient', 'service', 'preferred_date', 'priority', 'is_resolved']
    list_filter = ['priority', 'is_resolved']


@admin.register(Billing)
class BillingAdmin(admin.ModelAdmin):
    list_display = ['patient', 'total_amount', 'amount_paid', 'balance', 'status']
    list_filter = ['status']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['billing', 'amount', 'payment_method', 'payment_date', 'recorded_by']


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['user', 'title', 'notification_type', 'is_read', 'created_at']
    list_filter = ['is_read', 'notification_type']


admin.site.register(PasswordResetToken)