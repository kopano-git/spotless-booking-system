"""Opening hours and slot availability, shared by the availability API and booking validation."""
import zoneinfo
from datetime import date, datetime, timedelta

from django.utils import timezone

from .models import Booking

TZ = zoneinfo.ZoneInfo("Africa/Johannesburg")

# weekday() -> (opening hour, closing hour); None means closed.
# Mon-Fri 9am-6pm, Sat 9am-1pm, Sun closed. Keep in step with the footer in frontend/src/app/layout.tsx.
OPENING_HOURS = {
    0: (9, 18),
    1: (9, 18),
    2: (9, 18),
    3: (9, 18),
    4: (9, 18),
    5: (9, 13),
    6: None,
}

# Customers can't cancel or reschedule a booking this close to the appointment.
CHANGE_CUTOFF = timedelta(hours=24)


def within_change_cutoff(scheduled_at: datetime) -> bool:
    return scheduled_at - timezone.now() < CHANGE_CUTOFF

# Travel/turnaround time kept free after every job before the next one can start.
BUFFER_MINUTES = 30


def hours_needed(duration_minutes: int) -> int:
    return max(1, (duration_minutes + 59) // 60)


def available_slots(target_date: date, duration_minutes: int, exclude_booking_id=None) -> list:
    """Start times ("HH:00") on target_date where a service of this length fits.

    A slot must be within opening hours, finish by closing time, start in the future,
    and keep BUFFER_MINUTES clear between it and any pending or confirmed booking.
    The buffer isn't needed after the last job of the day, so it doesn't count against closing time.
    """
    hours = OPENING_HOURS[target_date.weekday()]
    if hours is None:
        return []
    open_hour, close_hour = hours

    now = timezone.now().astimezone(TZ)
    if target_date < now.date():
        return []

    existing = Booking.objects.filter(
        scheduled_at__date=target_date,
        status__in=["pending", "confirmed"],
    ).select_related("service")
    if exclude_booking_id:
        existing = existing.exclude(id=exclude_booking_id)

    blocked = set()
    for booking in existing:
        start = booking.scheduled_at.astimezone(TZ).hour
        # The job plus its buffer, so the next job starts after travel time.
        blocked.update(range(start, start + hours_needed(booking.service.duration_minutes + BUFFER_MINUTES)))

    work_hours = hours_needed(duration_minutes)  # must end by closing time
    occupied_hours = hours_needed(duration_minutes + BUFFER_MINUTES)  # must leave travel time before the next job
    slots = []
    for hour in range(open_hour, close_hour - work_hours + 1):
        if target_date == now.date() and hour <= now.hour:
            continue
        if any(h in blocked for h in range(hour, hour + occupied_hours)):
            continue
        slots.append(f"{hour:02d}:00")
    return slots


def is_slot_available(scheduled_at: datetime, duration_minutes: int, exclude_booking_id=None) -> bool:
    local = scheduled_at.astimezone(TZ)
    if local.minute or local.second:
        return False
    slot = f"{local.hour:02d}:00"
    return slot in available_slots(local.date(), duration_minutes, exclude_booking_id)
