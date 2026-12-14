"""Forgot-password flow: email a reset link, then set a new password with it."""
import logging

from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

logger = logging.getLogger(__name__)

MIN_PASSWORD_LENGTH = 6  # same as sign-up


class PasswordResetThrottle(AnonRateThrottle):
    """Limit reset requests per visitor so the form can't be used to spam inboxes."""
    rate = "5/hour"


def _mask(email: str) -> str:
    """t***@gmail.com: enough to recognise in logs without storing the full address."""
    name, _, domain = email.partition("@")
    return f"{name[:1]}***@{domain}"


def _send_reset_email(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    site = getattr(settings, "SITE_URL", "").rstrip("/")
    link = f"{site}/reset-password?uid={uid}&token={token}"
    minutes = settings.PASSWORD_RESET_TIMEOUT // 60

    message = "\n".join([
        f"Hi {user.username},",
        "",
        "We received a request to reset your Spotless password.",
        f"Your username is: {user.username}",
        "",
        f"Choose a new password here (the link works for {minutes} minutes):",
        link,
        "",
        "If you didn't ask for this, you can ignore this email. Your password won't change.",
        "",
        "The Spotless Team",
    ])
    try:
        send_mail(
            subject="Reset your Spotless password",
            message=message,
            from_email=None,
            recipient_list=[user.email],
            fail_silently=False,
        )
        logger.info("Sent password reset email for user #%s (%s) to %s", user.pk, user.username, _mask(user.email))
    except Exception:
        logger.exception("Could not send password reset email for user #%s", user.pk)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([PasswordResetThrottle])
def request_password_reset(request):
    email = (request.data.get("email") or "").strip()
    if not email:
        return Response({"email": ["Please enter your email address."]}, status=status.HTTP_400_BAD_REQUEST)

    users = [u for u in User.objects.filter(email__iexact=email, is_active=True) if u.has_usable_password()]
    for user in users:
        _send_reset_email(user)
    if not users:
        # Logged (with the address partly hidden) so "no email arrived" can be told apart from a send failure.
        logger.warning("Password reset requested for %s but no active account has that email", _mask(email))

    # Same reply whether or not the email has an account, so the form can't reveal who's registered.
    return Response({"message": "If an account uses that email, we've sent a link to reset your password."})


@api_view(["POST"])
@permission_classes([AllowAny])
def confirm_password_reset(request):
    uid = request.data.get("uid") or ""
    token = request.data.get("token") or ""
    password = request.data.get("password") or ""

    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    if user is None or not default_token_generator.check_token(user, token):
        return Response(
            {"token": ["This reset link is invalid or has expired. Please request a new one."]},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(password) < MIN_PASSWORD_LENGTH:
        return Response(
            {"password": [f"Password must be at least {MIN_PASSWORD_LENGTH} characters."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Changing the password also invalidates this link (the token depends on the password hash).
    user.set_password(password)
    user.save(update_fields=["password"])
    logger.info("Password reset for user #%s", user.pk)
    return Response({"message": "Your password has been reset.", "username": user.username})
