
const express = require("express");

const {
  trackVisitor,
} = require("../controllers/publicVisitorController");

const router = express.Router();

router.post("/", trackVisitor);

module.exports = router;
