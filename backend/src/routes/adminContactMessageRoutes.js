const express = require("express");

const {
  listContactMessages,
  getContactMessageDetails,
} = require("../controllers/adminContactMessageController");

const {
  updateStatus,
  updateNotes,
  listStatusHistory,
  listNotesHistory,
} = require("../controllers/adminContactWorkflowController");

const adminAuthModule =
  require("../middleware/protectAdmin");

const protectAdmin =
  typeof adminAuthModule === "function"
    ? adminAuthModule
    : adminAuthModule.protectAdmin;

if (typeof protectAdmin !== "function") {
  throw new Error(
    "protectAdmin middleware export was not found"
  );
}

const router = express.Router();

// All routes require administrator authentication.
router.use(protectAdmin);

// Existing read-only endpoints.
router.get("/", listContactMessages);

// Status management and history.
router.patch("/:id/status", updateStatus);
router.get("/:id/status-history", listStatusHistory);

// Administrator notes and history.
router.patch("/:id/notes", updateNotes);
router.get("/:id/notes-history", listNotesHistory);

// Existing individual enquiry endpoint.
router.get("/:id", getContactMessageDetails);

module.exports = router;