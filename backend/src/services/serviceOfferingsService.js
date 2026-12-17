'use strict';
const { getPool, sql } = require('../config/db');

const columns = `
  so.id, so.service_id, so.title, so.detail, so.display_order,
  so.is_active, so.created_at, so.updated_at,
  s.name AS service_name, s.is_active AS service_is_active`;

async function listAdminOfferings() {
  const pool = getPool();
  const result = await pool.request().query(`
    SELECT ${columns}
    FROM dbo.service_offerings so
    JOIN dbo.services s ON s.id = so.service_id
    ORDER BY s.name, so.display_order ASC, so.id ASC
  `);
  return result.recordset;
}

async function listPublicOfferings() {
  const pool = getPool();
  const result = await pool.request().query(`
    SELECT so.id, so.service_id, so.title, so.detail, so.display_order
    FROM dbo.service_offerings so
    JOIN dbo.services s ON s.id = so.service_id
    JOIN dbo.service_categories sc ON sc.id = s.category_id
    WHERE so.is_active = 1 AND s.is_active = 1 AND sc.is_active = 1
    ORDER BY so.service_id ASC, so.display_order ASC, so.id ASC
  `);
  return result.recordset;
}

async function createOffering({ serviceId, title, detail, displayOrder, isActive }) {
  const pool = getPool();
  const result = await pool.request()
    .input('serviceId', sql.BigInt, serviceId)
    .input('title', sql.NVarChar(160), title)
    .input('detail', sql.NVarChar(240), detail || null)
    .input('displayOrder', sql.Int, displayOrder)
    .input('isActive', sql.Bit, isActive)
    .query(`
      INSERT INTO dbo.service_offerings
        (service_id, title, detail, display_order, is_active)
      OUTPUT INSERTED.*
      SELECT s.id, @title, @detail, @displayOrder, @isActive
      FROM dbo.services s WHERE s.id = @serviceId;
    `);
  return result.recordset[0] || null;
}

async function findOffering(id) {
  const pool = getPool();
  const result = await pool.request()
    .input('id', sql.BigInt, id)
    .query(`SELECT * FROM dbo.service_offerings WHERE id = @id`);
  return result.recordset[0] || null;
}

async function updateOffering(id, fields) {
  const pool = getPool();
  const result = await pool.request()
    .input('id', sql.BigInt, id)
    .input('title', sql.NVarChar(160), fields.title)
    .input('detail', sql.NVarChar(240), fields.detail || null)
    .input('displayOrder', sql.Int, fields.displayOrder)
    .input('isActive', sql.Bit, fields.isActive)
    .query(`
      UPDATE dbo.service_offerings
      SET title = @title, detail = @detail, display_order = @displayOrder,
          is_active = @isActive, updated_at = SYSDATETIME()
      OUTPUT INSERTED.*
      WHERE id = @id;
    `);
  return result.recordset[0] || null;
}

module.exports = {
  listAdminOfferings, listPublicOfferings,
  createOffering, findOffering, updateOffering,
};
