const { sql,getPool } = require("../config/db");

// Retrieve all gallery images for administrators
const getAllGalleryImages = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      g.id,
      g.project_id,

      p.title AS project_title,
      p.slug AS project_slug,

      g.title,
      g.caption,
      g.alt_text,
      g.image_path,
      g.is_featured,
      g.is_active,
      g.display_order,
      g.created_at,
      g.updated_at

    FROM dbo.gallery_images g

    LEFT JOIN dbo.projects p
      ON g.project_id = p.id

    ORDER BY
      g.display_order ASC,
      g.id DESC
  `);

  return result.recordset;
};
const createGalleryImage = async ({
  projectId,
  title,
  caption,
  altText,
  imagePath,
  isFeatured = false,
  isActive = true,
  displayOrder = 0,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("projectId", sql.BigInt, projectId)
    .input("title", sql.NVarChar(200), title)
    .input("caption", sql.NVarChar(1000), caption)
    .input("altText", sql.NVarChar(255), altText)
    .input("imagePath", sql.NVarChar(500), imagePath)
    .input("isFeatured", sql.Bit, isFeatured)
    .input("isActive", sql.Bit, isActive)
    .input("displayOrder", sql.Int, displayOrder)
    .query(`
      INSERT INTO dbo.gallery_images (
        project_id,
        title,
        caption,
        alt_text,
        image_path,
        is_featured,
        is_active,
        display_order
      )
      OUTPUT
        INSERTED.id,
        INSERTED.project_id,
        INSERTED.title,
        INSERTED.caption,
        INSERTED.alt_text,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.display_order,
        INSERTED.created_at,
        INSERTED.updated_at
      VALUES (
        @projectId,
        @title,
        @caption,
        @altText,
        @imagePath,
        @isFeatured,
        @isActive,
        @displayOrder
      )
    `);

  return result.recordset[0];
};
const updateGalleryImage = async (
  imageId,
  {
    projectId,
    title,
    caption,
    altText,
    displayOrder,
  }
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("imageId", sql.BigInt, imageId)
    .input("projectId", sql.BigInt, projectId)
    .input("title", sql.NVarChar(200), title)
    .input("caption", sql.NVarChar(1000), caption)
    .input("altText", sql.NVarChar(255), altText)
    .input("displayOrder", sql.Int, displayOrder)
    .query(`
      UPDATE dbo.gallery_images
      SET
        project_id = @projectId,
        title = @title,
        caption = @caption,
        alt_text = @altText,
        display_order = @displayOrder,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.project_id,
        INSERTED.title,
        INSERTED.caption,
        INSERTED.alt_text,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.display_order,
        INSERTED.created_at,
        INSERTED.updated_at
      WHERE id = @imageId
    `);

  return result.recordset[0] || null;
};
const replaceGalleryImage = async (
  imageId,
  newImagePath
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("imageId", sql.BigInt, imageId)
    .input(
      "newImagePath",
      sql.NVarChar(500),
      newImagePath
    )
    .query(`
      UPDATE dbo.gallery_images
      SET
        image_path = @newImagePath,
        updated_at = SYSDATETIME()

      OUTPUT
        INSERTED.id,
        INSERTED.project_id,
        INSERTED.title,
        INSERTED.caption,
        INSERTED.alt_text,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.display_order,
        INSERTED.updated_at,

        DELETED.image_path
          AS previous_image_path

      WHERE id = @imageId
    `);

  return result.recordset[0] || null;
};

const deleteGalleryImageRecord = async (imageId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("imageId", sql.BigInt, imageId)
    .query(`
      DELETE FROM dbo.gallery_images

      OUTPUT
        DELETED.id,
        DELETED.project_id,
        DELETED.title,
        DELETED.image_path,
        DELETED.is_featured,
        DELETED.is_active

      WHERE id = @imageId
    `);

  return result.recordset[0] || null;
};
const updateGalleryVisibility = async (
  imageId,
  isActive
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("imageId", sql.BigInt, imageId)
    .input("isActive", sql.Bit, isActive)
    .query(`
      UPDATE dbo.gallery_images
      SET
        is_active = @isActive,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.project_id,
        INSERTED.title,
        INSERTED.image_path,
        INSERTED.is_active,
        INSERTED.is_featured,
        INSERTED.updated_at
      WHERE id = @imageId
    `);

  return result.recordset[0] || null;
};
const updateGalleryFeatured = async (
  imageId,
  isFeatured
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("imageId", sql.BigInt, imageId)
    .input("isFeatured", sql.Bit, isFeatured)
    .query(`
      UPDATE dbo.gallery_images
      SET
        is_featured = @isFeatured,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.project_id,
        INSERTED.title,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.updated_at
      WHERE id = @imageId
    `);

  return result.recordset[0] || null;
};
const getPublicGalleryImages = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      g.id,
      g.project_id,

      p.title AS project_title,
      p.slug AS project_slug,

      g.title,
      g.caption,
      g.alt_text,
      g.image_path,
      g.is_featured,
      g.display_order,
      g.created_at

    FROM dbo.gallery_images g

    LEFT JOIN dbo.projects p
      ON g.project_id = p.id

    LEFT JOIN dbo.service_categories sc
      ON p.category_id = sc.id

    WHERE
      g.is_active = 1

      AND (
        g.project_id IS NULL
        OR (
          p.is_active = 1
          AND sc.is_active = 1
        )
      )

    ORDER BY
      g.display_order ASC,
      g.id DESC
  `);

  return result.recordset;
};

const getPublicFeaturedGalleryImages = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      g.id,
      g.project_id,

      p.title AS project_title,
      p.slug AS project_slug,

      g.title,
      g.caption,
      g.alt_text,
      g.image_path,
      g.is_featured,
      g.display_order,
      g.created_at

    FROM dbo.gallery_images g

    LEFT JOIN dbo.projects p
      ON g.project_id = p.id

    LEFT JOIN dbo.service_categories sc
      ON p.category_id = sc.id

    WHERE
      g.is_active = 1
      AND g.is_featured = 1

      AND (
        g.project_id IS NULL
        OR (
          p.is_active = 1
          AND sc.is_active = 1
        )
      )

    ORDER BY
      g.display_order ASC,
      g.id DESC
  `);

  return result.recordset;
};
const getPublicGalleryImagesByProject = async (
  projectSlug
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input(
      "projectSlug",
      sql.NVarChar(220),
      projectSlug
    )
    .query(`
      SELECT
        g.id,
        g.project_id,

        p.title AS project_title,
        p.slug AS project_slug,

        sc.name AS category_name,
        sc.slug AS category_slug,

        g.title,
        g.caption,
        g.alt_text,
        g.image_path,
        g.is_featured,
        g.display_order,
        g.created_at

      FROM dbo.gallery_images g

      INNER JOIN dbo.projects p
        ON g.project_id = p.id

      INNER JOIN dbo.service_categories sc
        ON p.category_id = sc.id

      WHERE
        p.slug = @projectSlug
        AND g.is_active = 1
        AND p.is_active = 1
        AND sc.is_active = 1

      ORDER BY
        g.display_order ASC,
        g.id DESC
    `);

  return result.recordset;
};
module.exports = {
  getAllGalleryImages,
  createGalleryImage,
    updateGalleryImage,
    replaceGalleryImage,
  deleteGalleryImageRecord,
  updateGalleryVisibility,
  updateGalleryFeatured,
  getPublicGalleryImages,
  getPublicFeaturedGalleryImages,
  getPublicGalleryImagesByProject

};