const {
  getDashboardStats,
} = require("../services/adminDashboardService");

const getAdminDashboard = async (req, res, next) => {
  try {
    const stats = await getDashboardStats();

    return res.status(200).json({
      success: true,
      message: "Admin dashboard loaded successfully",

      admin: {
        id: req.admin.id,
        name: req.admin.name,
        email: req.admin.email,
        role: req.admin.role,
      },

      stats,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
};