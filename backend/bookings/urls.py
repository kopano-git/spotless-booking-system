from django.urls import path
from rest_framework.routers import DefaultRouter

from .password_reset import confirm_password_reset, request_password_reset

from .views import (
    BookingViewSet,
    email_test,
    ServiceViewSet,
    get_availability,
    get_user_profile,
    register_user,
)



router = DefaultRouter()
router.register("services", ServiceViewSet, basename="service")
router.register("bookings", BookingViewSet, basename="booking")

urlpatterns = [
    path("availability/", get_availability, name="availability"),
    path("register/", register_user, name="register"), # <-- ADD THIS
    path("me/", get_user_profile, name="me"),
    path("email-test/", email_test, name="email-test"),  # staff only
    path("password-reset/", request_password_reset, name="password-reset"),
    path("password-reset/confirm/", confirm_password_reset, name="password-reset-confirm"),

]

urlpatterns += router.urls