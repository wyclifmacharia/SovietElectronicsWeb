const express = require('express');
const protectAdmin = require('../middleware/protectAdmin');
const { listAdminUsers, createAdminUser } = require('../controllers/adminUsersController');

const router = express.Router();

router.use(protectAdmin);
router.use((req, res, next) => {
  // Authorize against the current DB-loaded admin, not a role supplied by the client.
  if (String(req.admin?.role || '').toUpperCase() !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Super Admin access required.' });
  }
  next();
});

router.get('/', listAdminUsers);
router.post('/', createAdminUser);

module.exports = router;
