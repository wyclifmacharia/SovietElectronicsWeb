const bcrypt = require("bcrypt");
const { getPool } = require("../config/db");

const findAdminByEmail = async (email) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("email", email)
    .query(`
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        profile_image,
        is_active,
        last_login_at,
        created_at,
        updated_at
      FROM admin
      WHERE email = @email
    `);

  return result.recordset[0] || null;
};
const findAdminById = async (adminId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("adminId", adminId)
    .query(`
      SELECT
        id,
        name,
        email,
        role,
        profile_image,
        is_active,
        last_login_at,
        created_at,
        updated_at
      FROM admin
      WHERE id = @adminId
    `);

  return result.recordset[0] || null;
};

const verifyAdminCredentials = async (email, password) => {
  const admin = await findAdminByEmail(email);

  if (!admin) {
    return null;
  }

  if (!admin.is_active) {
    throw new Error("Admin account is inactive");
  }

  const passwordMatches = await bcrypt.compare(
    password,
    admin.password_hash
  );

  if (!passwordMatches) {
    return null;
  }

  return admin;
};

const updateLastLogin = async (adminId) => {
  const pool = getPool();

  await pool
    .request()
    .input("adminId", adminId)
    .query(`
      UPDATE admin
      SET last_login_at = SYSDATETIME()
      WHERE id = @adminId
    `);
};
module.exports = {
  findAdminByEmail,
  verifyAdminCredentials,
  updateLastLogin,
    findAdminById,
};