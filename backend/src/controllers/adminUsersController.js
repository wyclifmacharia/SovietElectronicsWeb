const { getAdminUsers, createAdminUserRecord } = require('../services/adminUsersService');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const listAdminUsers = async (req, res, next) => {
  try {
    const users = await getAdminUsers();
    return res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

const createAdminUser = async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ success: false, message: 'A valid JSON object is required.' });
    }

    const { name, email, password, role } = body;
    if ([name, email, password, role].some((value) => typeof value !== 'string')) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required.' });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = role.trim().toUpperCase();

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({ success: false, message: 'Name must contain 1-100 characters.' });
    }
    if (!emailRegex.test(cleanEmail) || cleanEmail.length > 191) {
      return res.status(400).json({ success: false, message: 'A valid email (maximum 191 characters) is required.' });
    }
    if (!['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'CONTENT_MANAGER', 'BOOKING_MANAGER'].includes(cleanRole)) {
      return res.status(400).json({ success: false, message: 'Role must be ADMIN, SUPER_ADMIN, MANAGER, CONTENT_MANAGER, or BOOKING_MANAGER.' });
    }
    if (password.length < 6 || Buffer.byteLength(password, 'utf8') > 72 ||
        !/[a-z]/.test(password) || !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password) || !/[^\p{L}\p{N}]/u.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Use 6+ characters with uppercase, lowercase, number, and symbol (max 72 UTF-8 bytes).',
      });
    }

    const created = await createAdminUserRecord({
      actorId: req.admin.id,
      name: cleanName,
      email: cleanEmail,
      password,
      role: cleanRole,
    });

    res.set('Cache-Control', 'no-store');
    return res.status(201).json({
      success: true,
      message: `${cleanRole.replaceAll('_', ' ')} created successfully.`,
      user: created,
    });
  } catch (error) {
    if (error.code === 'DUPLICATE_ADMIN_EMAIL' || [2601, 2627].includes(error.number)) {
      return res.status(409).json({ success: false, message: 'An administrator with this email already exists.' });
    }
    return next(error);
  }
};

module.exports = { listAdminUsers, createAdminUser };
