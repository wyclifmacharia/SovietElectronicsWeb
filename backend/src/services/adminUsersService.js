const sql = require('mssql');
const bcrypt = require('bcrypt');
const { getPool } = require('../config/db');

const getAdminUsers = async () => {
  const pool = getPool();
  const result = await pool.request().query(`
    SELECT id, name, email, role, is_active, last_login_at, created_at
    FROM dbo.admin
    ORDER BY created_at DESC, id DESC
  `);
  return result.recordset;
};

const createAdminUserRecord = async ({ actorId, name, email, password, role }) => {
  // Hash before beginning the DB transaction to minimize lock duration.
  const passwordHash = await bcrypt.hash(password, 12);
  const pool = getPool();
  const transaction = new sql.Transaction(pool);
  let begun = false;

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
    begun = true;

    // Serialize account creation and reject duplicate emails across roles.
    const existing = await new sql.Request(transaction)
      .input('email', sql.NVarChar(191), email)
      .query(`
        SELECT TOP (1) id
        FROM dbo.admin WITH (TABLOCKX, HOLDLOCK)
        WHERE LOWER(LTRIM(RTRIM(email))) = @email
      `);

    if (existing.recordset.length > 0) {
      const duplicate = new Error('An administrator with this email already exists.');
      duplicate.code = 'DUPLICATE_ADMIN_EMAIL';
      throw duplicate;
    }

    const inserted = await new sql.Request(transaction)
      .input('name', sql.NVarChar(100), name)
      .input('email', sql.NVarChar(191), email)
      .input('passwordHash', sql.NVarChar(255), passwordHash)
      .input('role', sql.NVarChar(50), role)
      .query(`
        INSERT INTO dbo.admin (
          name, email, password_hash, role, is_active, created_at, updated_at
        )
        OUTPUT INSERTED.id, INSERTED.name, INSERTED.email,
               INSERTED.role, INSERTED.is_active, INSERTED.created_at
        VALUES (
          @name, @email, @passwordHash, @role, 1,
          SYSDATETIME(), SYSDATETIME()
        )
      `);

    const admin = inserted.recordset[0];

    // Keep all writes in the existing authentication table: dbo.admin.
    // This same record is used by findAdminByEmail/findAdminById.

    await new sql.Request(transaction)
      .input('actorId', sql.BigInt, actorId)
      .input('targetId', sql.BigInt, admin.id)
      .input('role', sql.NVarChar(50), role)
      .query(`
        INSERT INTO dbo.admin_user_audit
          (actor_admin_id, target_admin_id, action, target_role, created_at)
        VALUES (@actorId, @targetId, 'ADMIN_CREATED', @role, SYSDATETIME())
      `);

    await transaction.commit();
    begun = false;
    return admin;
  } catch (error) {
    if (begun) {
      try { await transaction.rollback(); } catch { /* preserve original error */ }
    }
    throw error;
  }
};

module.exports = { getAdminUsers, createAdminUserRecord };
