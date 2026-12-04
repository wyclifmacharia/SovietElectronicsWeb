const { getPool } = require("../config/db");

const getAllCategories = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      id,
      name,
      slug,
      description,
      is_active,
      created_at,
      updated_at
    FROM service_categories
    ORDER BY id ASC
  `);

  return result.recordset;
};
const createCategory = async ({
  name,
  slug,
  description,
  isActive = true,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("name", name)
    .input("slug", slug)
    .input("description", description || null)
    .input("isActive", isActive ? 1 : 0)
    .query(`
      INSERT INTO service_categories (
        name,
        slug,
        description,
        is_active
      )
      OUTPUT
        INSERTED.id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.description,
        INSERTED.is_active,
        INSERTED.created_at,
        INSERTED.updated_at
      VALUES (
        @name,
        @slug,
        @description,
        @isActive
      )
    `);

  return result.recordset[0];
};
const updateCategory = async (
  categoryId,
  {
    name,
    slug,
    description,
    isActive,
  }
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("categoryId", categoryId)
    .input("name", name)
    .input("slug", slug)
    .input("description", description || null)
    .input("isActive", isActive ? 1 : 0)
    .query(`
      UPDATE service_categories
      SET
        name = @name,
        slug = @slug,
        description = @description,
        is_active = @isActive,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.description,
        INSERTED.is_active,
        INSERTED.created_at,
        INSERTED.updated_at
      WHERE id = @categoryId
    `);

  return result.recordset[0] || null;
};

const deleteCategory = async (categoryId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("categoryId", categoryId)
    .query(`
      DELETE FROM service_categories
      OUTPUT
        DELETED.id,
        DELETED.name,
        DELETED.slug
      WHERE id = @categoryId
    `);

  return result.recordset[0] || null;
};
const getPublicCategories = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      id,
      name,
      slug,
      description
    FROM service_categories
    WHERE is_active = 1
    ORDER BY id ASC
  `);

  return result.recordset;
};

module.exports = {
  getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getPublicCategories,

};