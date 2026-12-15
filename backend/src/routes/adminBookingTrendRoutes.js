'use strict';

const express = require('express');
const protectAdmin = require('../middleware/protectAdmin');
const { getBookingTrend } = require('../controllers/adminBookingTrendController');

const router = express.Router();
router.get('/booking-trend', protectAdmin, getBookingTrend);
module.exports = router;
