const {
  changeContactMessageStatus,
  updateContactMessageNotes,
  getContactStatusHistory,
  getContactNotesHistory,
} = require("../services/adminContactWorkflowService");

const VALID_STATUSES = [
  "NEW",
  "READ",
  "REPLIED",
  "ARCHIVED",
];

const isValidId = (id) =>
  /^[1-9]\d*$/.test(id) &&
  Number.isSafeInteger(Number(id));

const validateMessageId = (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({
      success: false,
      message: "Invalid contact message ID",
    });

    return null;
  }

  return Number(req.params.id);
};

const validBody = (body) =>
  body !== null &&
  typeof body === "object" &&
  !Array.isArray(body);

// ============================================
// CHANGE STATUS
// ============================================

const updateStatus = async (req, res, next) => {
  try {
    const id = validateMessageId(req, res);
    if (id === null) return;

    if (!validBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "A JSON object is required",
      });
    }

    const { status, changeNote } = req.body;

    if (
      typeof status !== "string" ||
      !VALID_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact message status",
      });
    }

    if (
      changeNote !== undefined &&
      changeNote !== null &&
      typeof changeNote !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Change note must be a string",
      });
    }

    const note =
      typeof changeNote === "string"
        ? changeNote.trim()
        : "";

    if (note.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Change note is too long",
      });
    }

    if (status === "REPLIED" && !note) {
      return res.status(400).json({
        success: false,
        message:
          "A reply confirmation note is required",
      });
    }

    const result = await changeContactMessageStatus({
      id,
      newStatus: status,
      changeNote: note || null,
    });

    if (result.outcome === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Contact message not found",
      });
    }

    if (result.outcome === "INVALID_TRANSITION") {
      return res.status(409).json({
        success: false,
        message: "Invalid status transition",
        currentStatus: result.currentStatus,
        allowedTransitions: result.allowedTransitions,
      });
    }

    if (result.outcome === "UNCHANGED") {
      return res.status(200).json({
        success: true,
        changed: false,
        message: "Status is already up to date",
        status: result.status,
      });
    }

    return res.status(200).json({
      success: true,
      changed: true,
      message: "Contact status updated",
      data: {
        previousStatus: result.previousStatus,
        ...result.message,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// UPDATE ADMIN NOTES
// ============================================

const updateNotes = async (req, res, next) => {
  try {
    const id = validateMessageId(req, res);
    if (id === null) return;

    if (
      !validBody(req.body) ||
      !Object.prototype.hasOwnProperty.call(
        req.body,
        "adminNotes"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "adminNotes field is required",
      });
    }

    const rawNotes = req.body.adminNotes;

    if (
      rawNotes !== null &&
      typeof rawNotes !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "adminNotes must be a string or null",
      });
    }

    const adminNotes =
      typeof rawNotes === "string"
        ? rawNotes.trim() || null
        : null;

    if (adminNotes && adminNotes.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Administrator notes are too long",
      });
    }

    const result = await updateContactMessageNotes({
      id,
      adminNotes,
    });

    if (result.outcome === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Contact message not found",
      });
    }

    if (result.outcome === "UNCHANGED") {
      return res.status(200).json({
        success: true,
        changed: false,
        message: "Administrator notes unchanged",
      });
    }

    return res.status(200).json({
      success: true,
      changed: true,
      message: "Administrator notes updated",
      data: result.message,
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// STATUS HISTORY
// ============================================

const listStatusHistory = async (req, res, next) => {
  try {
    const id = validateMessageId(req, res);
    if (id === null) return;

    const history = await getContactStatusHistory(id);

    return res.status(200).json({
      success: true,
      data: history,
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// NOTES HISTORY
// ============================================

const listNotesHistory = async (req, res, next) => {
  try {
    const id = validateMessageId(req, res);
    if (id === null) return;

    const history = await getContactNotesHistory(id);

    return res.status(200).json({
      success: true,
      data: history,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateStatus,
  updateNotes,
  listStatusHistory,
  listNotesHistory,
};