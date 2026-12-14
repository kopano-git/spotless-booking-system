from rest_framework.decorators import action
from rest_framework import viewsets, mixins
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from .availability import OPENING_HOURS, available_slots, within_change_cutoff
from .models import Service, Booking
from .notifications import notify_owner
from .serializers import ServiceSerializer, BookingSerializer, RegisterSerializer
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from rest_framework.response import Response
from datetime import datetime

from django.conf import settings
from django.contrib.admin.views.decorators import staff_member_required
from django.core.mail import send_mail
from django.http import JsonResponse

@api_view(["GET"])
def get_availability(request):
    date_str = request.query_params.get("date")
    service_id = request.query_params.get("service_id")
    booking_id = request.query_params.get("booking_id")

    if not date_str:
        return Response({"error": "Date required"}, status=400)

    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return Response({"error": "Invalid date format. Use YYYY-MM-DD"}, status=400)

    duration = 60
    if service_id:
        service = Service.objects.filter(id=service_id).first()
        if service:
            duration = service.duration_minutes

    hours = OPENING_HOURS[target_date.weekday()]
    return Response({
        "available_slots": available_slots(target_date, duration, booking_id),
        "closed": hours is None,
    })

class ServiceViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Service.objects.filter(is_active=True)
    serializer_class = ServiceSerializer
    permission_classes = [AllowAny]

class BookingViewSet(mixins.CreateModelMixin,
                     mixins.ListModelMixin,
                     mixins.RetrieveModelMixin,
                     mixins.UpdateModelMixin, # <-- This enables PATCH
                     viewsets.GenericViewSet):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Fetch ALL bookings for the user, let the frontend split them into Upcoming/History
        return Booking.objects.filter(
            user=self.request.user
        ).select_related("service").order_by("-scheduled_at") # Order by newest first

    def get_object(self):
        # get_queryset() is already limited to the user's own bookings,
        # so other users' bookings return 404.
        obj = super().get_object()
        if obj.user != self.request.user:
            raise PermissionDenied("You can only manage your own bookings.")
        # Viewing is always allowed; only changes are blocked for finished bookings.
        if self.action != "retrieve" and obj.status in ['completed', 'cancelled']:
            raise ValidationError("You cannot modify a booking that is already completed or cancelled.")
        return obj

    def perform_update(self, serializer):
        previous_time = serializer.instance.scheduled_at
        booking = serializer.save()
        if booking.scheduled_at != previous_time:
            notify_owner(booking, "rescheduled", previous_time)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        if within_change_cutoff(booking.scheduled_at):
            raise ValidationError("You cannot cancel a booking within 24 hours of the appointment.")
        if booking.status == 'cancelled':
            raise ValidationError("This booking is already cancelled.")

        booking.status = 'cancelled'
        booking.save()
        notify_owner(booking, "cancelled")
        return Response({"message": "Booking cancelled successfully."}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({"message": "User created successfully"}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_profile(request):
    last_booking = Booking.objects.filter(user=request.user).order_by('-created_at').first()
    return Response({
        "username": request.user.username,
        "email": request.user.email,
        "last_phone": last_booking.customer_phone if last_booking else "",
        "last_address": last_booking.address if last_booking else ""
    })


@staff_member_required
def email_test(request):
    """Staff-only: send a test email to the booking alert address and show the result.

    Open /api/email-test/ while logged in to Django admin.
    """
    recipient = settings.BOOKING_NOTIFICATION_EMAIL
    password = settings.EMAIL_HOST_PASSWORD
    result = {
        "from": settings.DEFAULT_FROM_EMAIL,
        "to": recipient,
        "smtp": f"{settings.EMAIL_HOST}:{settings.EMAIL_PORT}",
        "smtp_user": settings.EMAIL_HOST_USER,
        # Never echo the password itself; only enough to spot a missing or mis-pasted one.
        "password_set": bool(password),
        "password_length": len(password.replace(" ", "")),
    }
    try:
        send_mail(
            subject="Spotless test email",
            message="If you can read this, booking emails from the website are working.",
            from_email=None,
            recipient_list=[recipient],
            fail_silently=False,
        )
        result["sent"] = True
    except Exception as e:
        result["sent"] = False
        result["error"] = f"{type(e).__name__}: {e}"
    return JsonResponse(result, json_dumps_params={"indent": 2})
