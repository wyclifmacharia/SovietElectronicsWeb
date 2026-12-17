'use strict';
const express = require('express');
const protectAdmin = require('../middleware/protectAdmin');
const { adminList, adminCreate, adminUpdate } = require('../controllers/serviceOfferingsController');
const router = express.Router();
router.use(protectAdmin);
router.use((req, res, next) => {
  const role = String(req.admin?.role || '').toUpperCase();
  if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'].includes(role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission to manage service offerings.' });
  }
  return next();
});
router.get('/', adminList);
router.post('/', adminCreate);
router.patch('/:id', adminUpdate);
module.exports = router;
