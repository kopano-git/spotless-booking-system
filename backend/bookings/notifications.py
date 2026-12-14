"""Emails to the business when bookings are made, rescheduled or cancelled."""
import logging
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

logger = logging.getLogger(__name__)


def _when(dt):
    local = timezone.localtime(dt)
    return local.strftime("%a %d %b %Y, %H:%M")


def _phone_link(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    if digits.startswith("0"):
        digits = "27" + digits[1:]
    return f"https://wa.me/{digits}" if digits else ""


def notify_owner(booking, event: str, previous_time=None):
    """Email BOOKING_NOTIFICATION_EMAIL about a booking.

    event is "new", "rescheduled" or "cancelled". Never raises: a failed email
    must not stop the customer's booking from going through.
    """
    recipient = getattr(settings, "BOOKING_NOTIFICATION_EMAIL", "")
    if not recipient:
        return

    service = booking.service
    start = booking.scheduled_at
    end = start + timedelta(minutes=service.duration_minutes)
    titles = {
        "new": "New booking",
        "rescheduled": "Booking rescheduled",
        "cancelled": "Booking cancelled",
    }
    title = titles.get(event, "Booking update")

    lines = [f"{title} — #{booking.pk}", ""]
    if event == "rescheduled" and previous_time:
        lines += [f"Was:      {_when(previous_time)}", f"Now:      {_when(start)}"]
    else:
        lines.append(f"When:     {_when(start)} – {timezone.localtime(end):%H:%M}")
    lines += [
        f"Service:  {service.get_category_display()} · {service.name}",
        f"Price:    R {service.price}",
        "",
        f"Customer: {booking.customer_name}",
        f"Phone:    {booking.customer_phone}",
    ]
    wa = _phone_link(booking.customer_phone)
    if wa:
        lines.append(f"WhatsApp: {wa}")
    email = booking.customer_email or (booking.user.email if booking.user else "")
    if email:
        lines.append(f"Email:    {email}")
    lines.append(f"Address:  {booking.address}")
    if booking.notes:
        lines.append(f"Notes:    {booking.notes}")
    site = getattr(settings, "SITE_URL", "").rstrip("/")
    if site:
        lines += ["", f"Manage in admin: {site}/admin/bookings/booking/{booking.pk}/change/"]

    local = timezone.localtime(start)
    subject = f"{title}: {service.name} ({service.get_category_display()}) · {local:%a %d %b %H:%M} · {booking.customer_name}"
    try:
        send_mail(
            subject=subject,
            message="\n".join(lines),
            from_email=None,
            recipient_list=[recipient],
            fail_silently=False,
        )
        logger.info("Sent %s booking notification for #%s to %s", event, booking.pk, recipient)
    except Exception:
        logger.exception("Could not send %s booking notification for #%s", event, booking.pk)


def notify_customer(booking):
    """Send the customer their booking confirmation. Never raises."""
    email = booking.customer_email or (booking.user.email if booking.user else "")
    if not email:
        logger.warning("No confirmation email for booking #%s: the customer's account has no email address", booking.pk)
        return

    service = booking.service
    start = timezone.localtime(booking.scheduled_at)
    end = start + timedelta(minutes=service.duration_minutes)
    item = "kicks" if service.category == "sneaker" else "ride"
    site = getattr(settings, "SITE_URL", "").rstrip("/")

    lines = [
        f"Hi {booking.customer_name},",
        "",
        "Your Spotless booking is confirmed. We'll come to you.",
        "",
        f"Booking ref:  #{booking.pk}",
        f"Service:      {service.get_category_display()} · {service.name}",
        f"When:         {start:%A, %d %B %Y}, {start:%H:%M} – {end:%H:%M}",
        f"Where:        {booking.address}",
        f"Price:        R {service.price}",
        "",
        "Payment is collected when we arrive, before the service starts. We accept cash, card or EFT.",
    ]
    if site:
        lines += [
            "",
            f"Need to reschedule or cancel? You can do it up to 24 hours before at {site}/my-bookings",
        ]
    lines += [
        "Questions? Reply to this email or WhatsApp us on 078 079 3185.",
        "",
        f"We can't wait to make your {item} spotless!",
        "",
        "The Spotless Team",
    ]

    try:
        send_mail(
            subject=f"Booking confirmed: {service.name} on {start:%a %d %b at %H:%M} ✨",
            message="\n".join(lines),
            from_email=None,
            recipient_list=[email],
            fail_silently=False,
        )
        logger.info("Sent confirmation email for booking #%s to %s", booking.pk, email)
    except Exception:
        logger.exception("Could not send confirmation email for booking #%s", booking.pk)
