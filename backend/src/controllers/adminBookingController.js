const {
  getAllAdminBookings,
  getAdminBookingById,
} = require("../services/adminBookingService");

// Allowed booking statuses
const VALID_STATUSES = [
  "NEW",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

// =============================================
// GET /api/admin/bookings
// =============================================

const listAdminBookings = async (req, res, next) => {
  try {
    const {
      page: rawPage = "1",
      limit: rawLimit = "20",
      status: rawStatus,
      serviceId: rawServiceId,
      search: rawSearch,
    } = req.query;

    // Validate pagination
    const validPositiveInteger = (value) =>
      typeof value === "string" &&
      /^[1-9]\d*$/.test(value);

    if (
      !validPositiveInteger(rawPage) ||
      !validPositiveInteger(rawLimit)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const page = Number(rawPage);
    const limit = Number(rawLimit);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page > 100000 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be between 1 and 100000, and limit between 1 and 100",
      });
    }

    // Validate status
    let status = null;

    if (rawStatus !== undefined) {
      if (
        typeof rawStatus !== "string" ||
        !VALID_STATUSES.includes(rawStatus)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status",
        });
      }

      status = rawStatus;
    }

    // Validate optional service ID
    let serviceId = null;

    if (rawServiceId !== undefined) {
      if (
        !validPositiveInteger(rawServiceId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }

      serviceId = Number(rawServiceId);

      if (
        !Number.isSafeInteger(serviceId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }
    }

    // Validate optional search
    let search = null;

    if (rawSearch !== undefined) {
      if (
        typeof rawSearch !== "string" ||
        rawSearch.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking search",
        });
      }

      search = rawSearch.trim() || null;
    }

    const result = await getAllAdminBookings({
      page,
      limit,
      status,
      serviceId,
      search,
    });

    return res.status(200).json({
      success: true,
      count: result.bookings.length,
      total: result.totalBookings,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      bookings: result.bookings,
    });

  } catch (error) {
    next(error);
  }
};

// =============================================
// GET /api/admin/bookings/:id
// =============================================

const getAdminBookingDetails = async (
  req,
  res,
  next
) => {
  try {
    const rawId = req.params.id;

    if (
      !/^[1-9]\d*$/.test(rawId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const bookingId = Number(rawId);

    if (
      !Number.isSafeInteger(bookingId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const booking =
      await getAdminBookingById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listAdminBookings,
  getAdminBookingDetails,
};