const {sql, getPool } = require("../config/db");
// Get all projects
const getAllProjects = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      p.id,
      p.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      p.title,
      p.slug,
      p.short_description,
      p.description,
      p.client_name,
      p.location,
      p.status,
      p.start_date,
      p.completion_date,
      p.cover_image_path,
      p.is_featured,
      p.is_active,
      p.display_order,
      p.created_at,
      p.updated_at
    FROM dbo.projects p
    INNER JOIN dbo.service_categories sc
      ON p.category_id = sc.id
    ORDER BY
      p.display_order ASC,
      p.id DESC
  `);

  return result.recordset;
};
// Create a new project
const createProject = async ({
  categoryId,
  title,
  slug,
  shortDescription,
  description,
  clientName,
  location,
  status = "PLANNED",
  startDate,
  completionDate,
  isFeatured = false,
  isActive = true,
  displayOrder = 0,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("categoryId", sql.BigInt, categoryId)
    .input("title", sql.NVarChar(200), title)
    .input("slug", sql.NVarChar(220), slug)
    .input("shortDescription", sql.NVarChar(500), shortDescription || null)
    .input("description", sql.NVarChar(sql.MAX), description || null)
    .input("clientName", sql.NVarChar(150), clientName || null)
    .input("location", sql.NVarChar(200), location || null)
    .input("status", sql.NVarChar(20), status)
    .input("startDate",sql.Date,startDate ? new Date(`${startDate}T00:00:00.000Z`) : null)
    .input("completionDate",sql.Date,completionDate? new Date(`${completionDate}T00:00:00.000Z`): null)
    .input("isFeatured", sql.Bit, isFeatured)
    .input("isActive", sql.Bit, isActive)
    .input("displayOrder", sql.Int, displayOrder)
    .query(` INSERT INTO dbo.projects (
        category_id,
        title,
        slug,
        short_description,
        description,
        client_name,
        location,
        status,
        start_date,
        completion_date,
        is_featured,
        is_active,
        display_order
      )
      OUTPUT
        INSERTED.id,
        INSERTED.category_id,
        INSERTED.title,
        INSERTED.slug,
        INSERTED.short_description,
        INSERTED.description,
        INSERTED.client_name,
        INSERTED.location,
        INSERTED.status,
        INSERTED.start_date,
        INSERTED.completion_date,
        INSERTED.cover_image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.display_order,
        INSERTED.created_at,
        INSERTED.updated_at
      VALUES (
        @categoryId,
        @title,
        @slug,
        @shortDescription,
        @description,
        @clientName,
        @location,
        @status,
        @startDate,
        @completionDate,
        @isFeatured,
        @isActive,
        @displayOrder
      )
    `);

  return result.recordset[0];
};
// Update project
const updateProject = async (projectId, {
  categoryId,
  title,
  slug,
  shortDescription,
  description,
  clientName,
  location,
  status,
  startDate,
  completionDate,
  isFeatured,
  isActive,
  displayOrder,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input("categoryId", sql.BigInt, categoryId)
    .input("title", sql.NVarChar(200), title)
    .input("slug", sql.NVarChar(220), slug)
    .input("shortDescription", sql.NVarChar(500), shortDescription || null)
    .input("description", sql.NVarChar(sql.MAX), description || null)
    .input("clientName", sql.NVarChar(150), clientName || null)
    .input("location", sql.NVarChar(200), location || null)
    .input("status", sql.NVarChar(20), status)
    .input(
      "startDate",
      sql.Date,
      startDate ? new Date(`${startDate}T00:00:00.000Z`) : null
    )
    .input(
      "completionDate",
      sql.Date,
      completionDate
        ? new Date(`${completionDate}T00:00:00.000Z`)
        : null
    )
    .input("isFeatured", sql.Bit, isFeatured)
    .input("isActive", sql.Bit, isActive)
    .input("displayOrder", sql.Int, displayOrder)
    .query(`
      UPDATE dbo.projects
      SET
        category_id = @categoryId,
        title = @title,
        slug = @slug,
        short_description = @shortDescription,
        description = @description,
        client_name = @clientName,
        location = @location,
        status = @status,
        start_date = @startDate,
        completion_date = @completionDate,
        is_featured = @isFeatured,
        is_active = @isActive,
        display_order = @displayOrder,
        updated_at = SYSDATETIME()
      OUTPUT INSERTED.*
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};
// Delete project
const deleteProject = async (projectId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .query(`
      DELETE FROM dbo.projects
      OUTPUT
        DELETED.id,
        DELETED.title,
        DELETED.slug,
        DELETED.cover_image_path
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};
// Update project cover image
const updateProjectCoverImage = async (
  projectId,
  coverImagePath
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input(
      "coverImagePath",
      sql.NVarChar(500),
      coverImagePath
    )
    .query(`
      UPDATE dbo.projects
      SET
        cover_image_path = @coverImagePath,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.title,
        INSERTED.slug,
        INSERTED.cover_image_path,
        INSERTED.updated_at,
        DELETED.cover_image_path AS previous_cover_image_path
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};
const updateProjectStatus = async (
  projectId,
  status
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input("status", sql.NVarChar(20), status)
    .query(`
      UPDATE dbo.projects
      SET
        status = @status,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.title,
        INSERTED.slug,
        INSERTED.status,
        INSERTED.start_date,
        INSERTED.completion_date,
        INSERTED.updated_at
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};

const updateProjectFeatured = async (
  projectId,
  isFeatured
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input("isFeatured", sql.Bit, isFeatured)
    .query(`
      UPDATE dbo.projects
      SET
        is_featured = @isFeatured,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.title,
        INSERTED.slug,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.updated_at
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};
const updateProjectVisibility = async (
  projectId,
  isActive
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input("isActive", sql.Bit, isActive)
    .query(`
      UPDATE dbo.projects
      SET
        is_active = @isActive,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.title,
        INSERTED.slug,
        INSERTED.status,
        INSERTED.is_active,
        INSERTED.is_featured,
        INSERTED.updated_at
      WHERE id = @projectId
    `);

  return result.recordset[0] || null;
};
const getPublicProjects = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      p.id,
      p.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      p.title,
      p.slug,
      p.short_description,
      p.location,
      p.status,
      p.start_date,
      p.completion_date,
      p.cover_image_path,
      p.is_featured,
      p.display_order
    FROM dbo.projects p
    INNER JOIN dbo.service_categories sc
      ON p.category_id = sc.id
    WHERE
      p.is_active = 1
      AND sc.is_active = 1
    ORDER BY
      p.display_order ASC,
      p.id DESC
  `);

  return result.recordset;
};
const getPublicFeaturedProjects = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      p.id,
      p.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      p.title,
      p.slug,
      p.short_description,
      p.location,
      p.status,
      p.start_date,
      p.completion_date,
      p.cover_image_path,
      p.is_featured,
      p.display_order
    FROM dbo.projects p
    INNER JOIN dbo.service_categories sc
      ON p.category_id = sc.id
    WHERE
      p.is_active = 1
      AND p.is_featured = 1
      AND sc.is_active = 1
    ORDER BY
      p.display_order ASC,
      p.id DESC
  `);

  return result.recordset;
};
const getPublicProjectsByCategory = async (
  categorySlug
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input(
      "categorySlug",
      sql.NVarChar(120),
      categorySlug
    )
    .query(`
      SELECT
        p.id,
        p.category_id,
        sc.name AS category_name,
        sc.slug AS category_slug,
        p.title,
        p.slug,
        p.short_description,
        p.location,
        p.status,
        p.start_date,
        p.completion_date,
        p.cover_image_path,
        p.is_featured,
        p.display_order
      FROM dbo.projects p
      INNER JOIN dbo.service_categories sc
        ON p.category_id = sc.id
      WHERE
        sc.slug = @categorySlug
        AND p.is_active = 1
        AND sc.is_active = 1
      ORDER BY
        p.display_order ASC,
        p.id DESC
    `);

  return result.recordset;
};
const getPublicProjectBySlug = async (slug) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("slug", sql.NVarChar(220), slug)
    .query(`
      SELECT
        p.id,
        p.category_id,
        sc.name AS category_name,
        sc.slug AS category_slug,
        p.title,
        p.slug,
        p.short_description,
        p.description,
        p.location,
        p.status,
        p.start_date,
        p.completion_date,
        p.cover_image_path,
        p.is_featured,
        p.display_order,
        p.created_at,
        p.updated_at
      FROM dbo.projects p
      INNER JOIN dbo.service_categories sc
        ON p.category_id = sc.id
      WHERE
        p.slug = @slug
        AND p.is_active = 1
        AND sc.is_active = 1
    `);

  return result.recordset[0] || null;
};

module.exports = {
  getAllProjects,
  createProject,
  updateProject,
  deleteProject,
  updateProjectCoverImage,
  updateProjectStatus,
  updateProjectFeatured,
  updateProjectVisibility,
  getPublicProjects,
  getPublicFeaturedProjects,
  getPublicProjectsByCategory,
  getPublicProjectBySlug,
};