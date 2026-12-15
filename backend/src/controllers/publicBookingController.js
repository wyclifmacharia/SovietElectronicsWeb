const {
  createCustomerBooking,
} = require("../services/bookingService");

// Validate optional text fields
const validateOptionalText = (value, maxLength) => {
  if (value === undefined || value === null) {
    return true;
  }

  return (
    typeof value === "string" &&
    value.trim().length <= maxLength
  );
};

const createBooking = async (req, res, next) => {
  try {
    const {
      serviceId,
      customerName,
      customerEmail,
      customerPhone,
      serviceAddress,
      preferredDate,
      preferredTime,
      customerMessage,
    } = req.body || {};
    // Require a UUID v4 idempotency key
const idempotencyKey = req.get("Idempotency-Key");

const validIdempotencyKey =
  typeof idempotencyKey === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    idempotencyKey
  );

if (!validIdempotencyKey) {
  return res.status(400).json({
    success: false,
    message:
      "A valid UUID v4 Idempotency-Key header is required",
  });
}

    // 1. Validate customer name
    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      customerName.trim().length > 160
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid customer name is required",
      });
    }

    // 2. Validate customer phone
    const phone =
      typeof customerPhone === "string"
        ? customerPhone.trim()
        : "";

    const digitCount =
      phone.replace(/\D/g, "").length;

    if (
      phone.length > 30 ||
      !/^\+?[0-9 ()-]+$/.test(phone) ||
      digitCount < 7 ||
      digitCount > 15
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid customer phone is required",
      });
    }

    // 3. Validate optional email
    if (
      !validateOptionalText(customerEmail, 254) ||
      (
        customerEmail &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          customerEmail.trim()
        )
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer email",
      });
    }

    // 4. Validate optional text
    if (
      !validateOptionalText(serviceAddress, 500) ||
      !validateOptionalText(customerMessage, 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid address or customer message",
      });
    }

    // // 5. Validate optional service ID
    // let parsedServiceId = null;

    // if (
    //   serviceId !== undefined &&
    //   serviceId !== null &&
    //   serviceId !== ""
    // ) {
    //   parsedServiceId = Number(serviceId);

    //   if (
    //     !Number.isSafeInteger(parsedServiceId) ||
    //     parsedServiceId <= 0
    //   ) {
    //     return res.status(400).json({
    //       success: false,
    //       message: "Invalid service ID",
    //     });
    //   }

    // //   const available =
    // //     await isServiceAvailable(parsedServiceId);

    //   if (!available) {
    //     return res.status(400).json({
    //       success: false,
    //       message: "Selected service is unavailable",
    //     });
    //   }
    // }

    // 5. Validate optional service ID
    let parsedServiceId = null;

    if (
      serviceId !== undefined &&
      serviceId !== null &&
      serviceId !== ""
    ) {
      parsedServiceId = Number(serviceId);

      if (
        !Number.isSafeInteger(parsedServiceId) ||
        parsedServiceId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }
    }


    // 6. Validate preferred appointment date
    let validatedDate = null;

    if (
      preferredDate !== undefined &&
      preferredDate !== null &&
      preferredDate !== ""
    ) {
      if (
        typeof preferredDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(
          preferredDate
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Date must be YYYY-MM-DD",
        });
      }

      const date = new Date(
        `${preferredDate}T00:00:00.000Z`
      );

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !==
          preferredDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid preferred date",
        });
      }

      // Compare dates using Kenya local time.
      const parts = new Intl.DateTimeFormat(
        "en-GB",
        {
          timeZone: "Africa/Nairobi",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }
      ).formatToParts(new Date());

      const dateParts = Object.fromEntries(
        parts
          .filter(part => part.type !== "literal")
          .map(part => [part.type, part.value])
      );

      const today =
        `${dateParts.year}-${dateParts.month}-${dateParts.day}`;

      if (preferredDate < today) {
        return res.status(400).json({
          success: false,
          message: "Preferred date cannot be in the past",
        });
      }

      validatedDate = preferredDate;
    }

    // 7. Validate preferred appointment time
    let validatedTime = null;

    if (
      preferredTime !== undefined &&
      preferredTime !== null &&
      preferredTime !== ""
    ) {
      if (
        typeof preferredTime !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(
          preferredTime
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Time must be HH:mm",
        });
      }

      if (!validatedDate) {
        return res.status(400).json({
          success: false,
          message:
            "Preferred date is required when time is supplied",
        });
      }

      validatedTime = preferredTime;
    }

    // 8. Save booking to SQL Server
    // const booking = await createCustomerBooking({
    //   serviceId: parsedServiceId,
    //   customerName: customerName.trim(),
    //   customerEmail:
    //     customerEmail?.trim() || null,
    //   customerPhone: phone,
    //   serviceAddress:
    //     serviceAddress?.trim() || null,
    //   preferredDate: validatedDate,
    //   preferredTime: validatedTime,
    //   customerMessage:
    //     customerMessage?.trim() || null,
    // });


const booking = await createCustomerBooking({
  idempotencyKey,
  serviceId: parsedServiceId,
  customerName: customerName.trim(),
  customerEmail:
    customerEmail?.trim() || null,
  customerPhone: phone,
  serviceAddress:
    serviceAddress?.trim() || null,
  preferredDate: validatedDate,
  preferredTime: validatedTime,
  customerMessage:
    customerMessage?.trim() || null,
});

return res.status(
  booking.replayed ? 200 : 201
).json({
  success: true,

  message: booking.replayed
    ? "Existing booking request returned successfully"
    : "Booking request submitted successfully",

  replayed: booking.replayed,

  booking: {
    bookingReference:
      booking.booking_reference,

    status: booking.status,

    createdAt: booking.created_at,
  },
});

  } catch (error) {

  if (
    error.code ===
    "BOOKING_IDEMPOTENCY_CONFLICT"
  ) {
    return res.status(409).json({
      success: false,
      message:
        "This idempotency key has already been used for a different booking request",
    });
  }

  if (
    error.code ===
    "BOOKING_SERVICE_UNAVAILABLE"
  ) {
    return res.status(400).json({
      success: false,
      message: "Selected service is unavailable",
    });
  }

  next(error);

}
};
module.exports = {
  createBooking,
};