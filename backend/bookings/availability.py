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


# Start times are offered every SLOT_MINUTES from opening time.
SLOT_MINUTES = 30


def _minutes(dt: datetime) -> int:
    """Minutes since midnight, South African time."""
    local = dt.astimezone(TZ)
    return local.hour * 60 + local.minute


def available_slots(target_date: date, duration_minutes: int, exclude_booking_id=None) -> list:
    """Start times ("HH:MM", every SLOT_MINUTES) on target_date where a service of this length fits.

    A slot must be within opening hours, finish by closing time, start in the future,
    and keep BUFFER_MINUTES clear between it and any pending or confirmed booking.
    The buffer isn't needed after the last job of the day, so it doesn't count against closing time.
    """
    hours = OPENING_HOURS[target_date.weekday()]
    if hours is None:
        return []
    open_min, close_min = hours[0] * 60, hours[1] * 60

    now = timezone.now().astimezone(TZ)
    if target_date < now.date():
        return []
    earliest = _minutes(now) + 1 if target_date == now.date() else 0  # only future start times

    existing = Booking.objects.filter(
        scheduled_at__date=target_date,
        status__in=["pending", "confirmed"],
    ).select_related("service")
    if exclude_booking_id:
        existing = existing.exclude(id=exclude_booking_id)

    # Each booking occupies its job plus the buffer after it, so the next job starts after travel time.
    busy = []
    for booking in existing:
        start = _minutes(booking.scheduled_at)
        busy.append((start, start + booking.service.duration_minutes + BUFFER_MINUTES))

    slots = []
    for start in range(open_min, close_min - duration_minutes + 1, SLOT_MINUTES):
        if start < earliest:
            continue
        end = start + duration_minutes + BUFFER_MINUTES  # this job plus travel time before the next one
        if any(start < busy_end and busy_start < end for busy_start, busy_end in busy):
            continue
        slots.append(f"{start // 60:02d}:{start % 60:02d}")
    return slots


def is_slot_available(scheduled_at: datetime, duration_minutes: int, exclude_booking_id=None) -> bool:
    local = scheduled_at.astimezone(TZ)
    if local.second or local.microsecond:
        return False
    slot = f"{local.hour:02d}:{local.minute:02d}"
    return slot in available_slots(local.date(), duration_minutes, exclude_booking_id)
