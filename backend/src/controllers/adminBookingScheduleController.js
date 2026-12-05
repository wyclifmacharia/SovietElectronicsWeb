const {
  getActiveBookingStaff,
  scheduleBooking,
  getBookingScheduleHistory,
} = require("../services/bookingScheduleService");

const parsePositiveId = (value) => {
  const text = String(value ?? "");

  if (!/^[1-9]\d*$/.test(text)) {
    return null;
  }

  const id = Number(text);

  return Number.isSafeInteger(id) ? id : null;
};

const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

// GET /api/admin/booking-staff
const listActiveBookingStaff = async (req, res, next) => {
  try {
    const staff = await getActiveBookingStaff();

    return res.status(200).json({
      success: true,
      count: staff.length,
      staff,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/bookings/:id/schedule
const changeBookingSchedule = async (req, res, next) => {
  try {
    const bookingId = parsePositiveId(req.params.id);

    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const {
      staffId,
      scheduledDate,
      scheduledTime,
      scheduleNotes,
      changeNote,
    } = req.body || {};

    const parsedStaffId = parsePositiveId(staffId);

    if (parsedStaffId === null) {
      return res.status(400).json({
        success: false,
        message: "Valid staff ID is required",
      });
    }

    if (!isValidDate(scheduledDate)) {
      return res.status(400).json({
        success: false,
        message: "Valid scheduledDate (YYYY-MM-DD) is required",
      });
    }

    if (
      typeof scheduledTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(
        scheduledTime
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheduled time must be HH:mm",
      });
    }

    for (const value of [scheduleNotes, changeNote]) {
      if (
        value !== undefined &&
        value !== null &&
        (
          typeof value !== "string" ||
          value.trim().length > 500
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Scheduling notes must be text up to 500 characters",
        });
      }
    }

    // Reject appointments that are not in the future.
    // Kenya is UTC+03:00 throughout the year.
    const kenyaNow = new Date(
      Date.now() + 3 * 60 * 60 * 1000
    ).toISOString();

    const today = kenyaNow.slice(0, 10);
    const currentTime = kenyaNow.slice(11, 16);

    if (
      scheduledDate < today ||
      (
        scheduledDate === today &&
        scheduledTime <= currentTime
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheduled appointment must be in the future",
      });
    }

    const result = await scheduleBooking({
      bookingId,
      staffId: parsedStaffId,
      scheduledDate,
      scheduledTime,
      scheduleNotes: scheduleNotes?.trim() || null,
      changeNote: changeNote?.trim() || null,
    });

    const errors = {
      NOT_FOUND: [404, "Booking not found"],
      INVALID_STATUS: [
        409,
        "Only CONFIRMED bookings can be scheduled",
      ],
      STAFF_UNAVAILABLE: [
        400,
        "Selected staff member is unavailable",
      ],
      PAST_APPOINTMENT: [
        400,
        "Scheduled appointment must be in the future",
      ],
      SCHEDULE_CONFLICT: [
        409,
        "Staff member already has a booking at this date and time",
      ],
      LOCK_BUSY: [
        503,
        "Scheduling is currently busy. Retry the request.",
      ],
    };

    if (errors[result.outcome]) {
      const [statusCode, message] = errors[result.outcome];

      return res.status(statusCode).json({
        success: false,
        message,
        ...(result.current_status
          ? { currentStatus: result.current_status }
          : {}),
      });
    }

    const changed = result.outcome === "UPDATED";

    return res.status(200).json({
      success: true,
      message: changed
        ? "Booking scheduled successfully"
        : "Booking schedule is unchanged",
      changed,
      booking: {
        id: result.id,
        bookingReference: result.booking_reference,
        status: result.status,
        scheduledDate: result.scheduled_date?.trim(),
        scheduledTime: result.scheduled_time?.trim(),
        assignedStaffId: result.assigned_staff_id,
        assignedStaffName: result.assigned_staff_name,
        assignedStaffRole: result.assigned_staff_role,
        scheduleNotes: result.schedule_notes,
        scheduleUpdatedAt: result.schedule_updated_at,
      },
    });

  } catch (error) {
    next(error);
  }
};

// GET /api/admin/bookings/:id/schedule-history
const listBookingScheduleHistory = async (
  req,
  res,
  next
) => {
  try {
    const bookingId = parsePositiveId(req.params.id);

    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const result =
      await getBookingScheduleHistory(bookingId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      booking: result.booking,
      count: result.history.length,
      history: result.history,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listActiveBookingStaff,
  changeBookingSchedule,
  listBookingScheduleHistory,
};