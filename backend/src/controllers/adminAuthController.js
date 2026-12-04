const {
  verifyAdminCredentials,
  updateLastLogin,
} = require("../services/adminAuthService");

const generateToken = require("../utils/generateToken");

const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    const admin = await verifyAdminCredentials(
      email.trim().toLowerCase(),
      password
    );

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });


    }
    await updateLastLogin(admin.id);

    const token = generateToken(admin);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        profileImage: admin.profile_image,
      },
    });
  } catch (error) {
    next(error);
  }
};
const getCurrentAdmin = async (req, res, next) => {
  try {
    const admin = req.admin;

    return res.status(200).json({
      success: true,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        profileImage: admin.profile_image,
        isActive: admin.is_active,
        lastLoginAt: admin.last_login_at,
        createdAt: admin.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
};
const logoutAdmin = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
};
module.exports = {
  loginAdmin,
  getCurrentAdmin,
  logoutAdmin,
};