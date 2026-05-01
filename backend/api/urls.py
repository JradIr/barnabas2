from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path('auth/register/', views.RegisterView.as_view()),
    path('auth/login/', views.LoginView.as_view()),
    path('auth/admin-login/', views.AdminLoginView.as_view()),
    path('auth/logout/', views.LogoutView.as_view()),
    path('auth/me/', views.MeView.as_view()),
    path('auth/forgot-password/', views.ForgotPasswordView.as_view()),
    path('auth/reset-password/', views.ResetPasswordView.as_view()),
    path('auth/change-password/', views.ChangePasswordView.as_view()),

    # Profile
    path('profile/', views.CompleteProfileView.as_view()),

    # Services
    path('services/', views.ServiceListView.as_view()),

    # Slots / Calendar
    path('slots/', views.AvailableSlotsView.as_view()),
    path('calendar/', views.CalendarSlotsView.as_view()),

    # Appointments
    path('appointments/', views.AppointmentListCreateView.as_view()),
    path('appointments/<int:pk>/', views.AppointmentDetailView.as_view()),

    # Waiting List
    path('waiting-list/', views.WaitingListView.as_view()),
    path('waiting-list/recommendations/', views.AIWaitingListRecommendationView.as_view()),

    # Billing
    path('billing/', views.BillingListView.as_view()),
    path('billing/<int:pk>/', views.BillingDetailView.as_view()),
    path('billing/report/', views.BillingReportView.as_view()),
    path('payments/', views.AddPaymentView.as_view()),

    # Notifications
    path('notifications/', views.NotificationListView.as_view()),
    path('notifications/<int:pk>/read/', views.MarkNotificationReadView.as_view()),

    # Patients
    path('patients/', views.PatientListView.as_view()),
    path('patients/<int:pk>/', views.PatientDetailView.as_view()),

    # Staff management
    path('staff/', views.StaffListView.as_view()),
    path('staff/<int:pk>/', views.StaffDetailView.as_view()),

    # Dashboard
    path('dashboard/stats/', views.DashboardStatsView.as_view()),
]