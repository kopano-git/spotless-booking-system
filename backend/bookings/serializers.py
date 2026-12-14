import zoneinfo
from django.conf import settings # <-- ADD THIS
from twilio.rest import Client   # <-- ADD THIS
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .availability import is_slot_available, within_change_cutoff
from .notifications import notify_owner
from .models import Service, Booking


class ServiceSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Service
        fields = ["id", "name", "category", "category_display",
                  "description", "price", "duration_minutes"]


class BookingSerializer(serializers.ModelSerializer):
    service_detail = ServiceSerializer(source="service", read_only=True)

    scheduled_at_display = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id", "customer_name", "customer_phone", "customer_email",
            "service", "service_detail", 
            "scheduled_at",         # <-- Standard field for writing (POST/PATCH)
            "scheduled_at_display", # <-- Custom field for reading (GET)
            "location_type", "address", "notes", "status", "payment_status",
            "payment_method", "created_at",
        ]
        read_only_fields = ["status", "payment_status", "payment_method", "created_at"]

    def get_scheduled_at_display(self, obj):
        if not obj.scheduled_at:
            return None
        # Use Django's timezone.localtime to convert UTC to local time safely
        local_time = timezone.localtime(obj.scheduled_at)
        return local_time.isoformat()

    def validate(self, data):
        data['location_type'] = 'mobile'
        # On a partial update (e.g. only changing the time) fall back to the saved address.
        address = data.get("address", getattr(self.instance, "address", None))
        if not address:
            raise serializers.ValidationError({"address": "Address is required for mobile service."})

        # Re-check the slot on the server: opening hours, not in the past, not already taken.
        scheduled_at = data.get("scheduled_at")
        if (
            self.instance
            and scheduled_at
            and scheduled_at != self.instance.scheduled_at
            and within_change_cutoff(self.instance.scheduled_at)
        ):
            raise serializers.ValidationError({
                "scheduled_at": "You cannot reschedule a booking within 24 hours of the appointment."
            })
        if scheduled_at:
            service = data.get("service") or getattr(self.instance, "service", None)
            duration = service.duration_minutes if service else 60
            exclude_id = self.instance.id if self.instance else None
            if not is_slot_available(scheduled_at, duration, exclude_id):
                raise serializers.ValidationError({
                    "scheduled_at": "That time is no longer available. Please pick another slot."
                })
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['user'] = request.user

        booking = super().create(validated_data)
        local_time = timezone.localtime(booking.scheduled_at)  # stored in UTC; show SAST

        notify_owner(booking, "new")
        
        # 1. Send Email (only if email is provided). A mail failure must not fail the booking.
        if booking.customer_email:
            try:
                send_mail(
                    subject="Your Spotless Booking is Confirmed! ✨",
                    message=f"Hi {booking.customer_name},\n\n"
                            f"Your booking for {booking.service.name} has been confirmed.\n\n"
                            f"📅 Date & Time: {local_time.strftime('%A, %d %B %Y at %H:%M')}\n"
                            f"📍 Address: {booking.address}\n\n"
                            f"Payment is collected upon arrival before the service begins.\n\n"
                            f"We can't wait to make your { 'kicks' if booking.service.category == 'sneaker' else 'ride' } spotless!\n\n"
                            f"Best regards,\n"
                            f"The Spotless Team",
                    from_email=None,  
                    recipient_list=[booking.customer_email],
                    fail_silently=False,
                )
            except Exception as e:
                print(f"CUSTOMER EMAIL ERROR: {str(e)}")

        # 2. Send SMS (only if phone and Twilio keys exist)
        if booking.customer_phone and settings.TWILIO_ACCOUNT_SID:
            try:
                client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
                
                phone = booking.customer_phone.strip()
                if not phone.startswith("+"):
                    if phone.startswith("0"):
                        phone = "+27" + phone[1:] 
                
                formatted_date = local_time.strftime('%A, %d %B at %H:%M')
                
                message_body = (
                    f"Hi {booking.customer_name}, your Spotless booking for "
                    f"{booking.service.name} is confirmed for {formatted_date}. "
                    f"Payment is collected upon arrival. See you soon!"
                )

                client.messages.create(
                    body=message_body,
                    from_=settings.TWILIO_PHONE_NUMBER,
                    to=phone
                )
                print(f"SMS sent successfully to {phone}")
                
            except Exception as e:
                print(f"TWILIO SMS ERROR: {str(e)}")

        return booking


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        required=True,
        validators=[UniqueValidator(queryset=User.objects.all())]
    )
    password = serializers.CharField(write_only=True, required=True, min_length=6)

    class Meta:
        model = User
        fields = ('username', 'email', 'password')

    def create(self, validated_data):
        try:
            user = User.objects.create_user(
                username=validated_data['username'],
                email=validated_data['email'],
                password=validated_data['password']
            )
            # Explicitly ensure the user is saved
            user.save()
            return user
        except Exception as e:
            import traceback
            error_msg = f"REGISTRATION ERROR: {str(e)} | Traceback: {traceback.format_exc()}"
            print(error_msg) 
            raise serializers.ValidationError({"error": str(e)})

