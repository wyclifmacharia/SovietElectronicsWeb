const {
  updateBookingStatus,
  getBookingStatusHistory,
} = require("../services/bookingStatusService");

const VALID_STATUSES = [
  "NEW",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const parseBookingId = (rawId) => {
  if (
    typeof rawId !== "string" ||
    !/^[1-9]\d*$/.test(rawId)
  ) {
    return null;
  }

  const id = Number(rawId);

  return Number.isSafeInteger(id) ? id : null;
};

// =============================================
// PATCH /api/admin/bookings/:id/status
// =============================================

const changeAdminBookingStatus = async (
  req,
  res,
  next
) => {
  try {
    const bookingId = parseBookingId(req.params.id);

    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const { status, note } = req.body || {};

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status",
      });
    }

    if (
      note !== undefined &&
      note !== null &&
      typeof note !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Status note must be text",
      });
    }

    const cleanNote =
      typeof note === "string"
        ? note.trim()
        : "";

    if (cleanNote.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Status note cannot exceed 500 characters",
      });
    }

    // Cancellation requires a documented reason.
    if (
      status === "CANCELLED" &&
      !cleanNote
    ) {
      return res.status(400).json({
        success: false,
        message: "Cancellation reason is required",
      });
    }

    const result = await updateBookingStatus(
      bookingId,
      status,
      cleanNote || null
    );

    if (result.outcome === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (result.outcome === "INVALID_TRANSITION") {
      return res.status(409).json({
        success: false,
        message: "Invalid booking status transition",
        currentStatus: result.current_status,
        requestedStatus: result.requested_status,
      });
    }

    const changed = result.outcome === "UPDATED";

    return res.status(200).json({
      success: true,
      message: changed
        ? "Booking status updated successfully"
        : "Booking already has the requested status",
      changed,
      booking: {
        id: result.id,
        bookingReference:
          result.booking_reference,
        previousStatus:
          result.previous_status,
        status: result.status,
        updatedAt: result.updated_at,
      },
    });

  } catch (error) {
    next(error);
  }
};

// =============================================
// GET /api/admin/bookings/:id/status-history
// =============================================

const listAdminBookingStatusHistory = async (
  req,
  res,
  next
) => {
  try {
    const bookingId = parseBookingId(req.params.id);

    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const result =
      await getBookingStatusHistory(bookingId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      bookingReference: result.bookingReference,
      currentStatus: result.currentStatus,
      count: result.history.length,
      history: result.history,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  changeAdminBookingStatus,
  listAdminBookingStatusHistory,
};