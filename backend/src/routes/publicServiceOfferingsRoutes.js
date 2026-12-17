'use strict';
const express = require('express');
const { publicList } = require('../controllers/serviceOfferingsController');
const router = express.Router();
router.get('/', publicList);
module.exports = router;
