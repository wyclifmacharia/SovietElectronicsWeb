const { getPool } = require("../config/db");

const getAllServices = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      s.id,
      s.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      s.name,
      s.slug,
      s.short_description,
      s.description,
      s.pricing_info,
      s.image_path,
      s.is_featured,
      s.is_active,
      s.display_order,
      s.created_at,
      s.updated_at
    FROM services s
    INNER JOIN service_categories sc
      ON s.category_id = sc.id
    ORDER BY
      s.display_order ASC,
      s.id ASC
  `);

  return result.recordset;
};
const createService = async ({
  categoryId,
  name,
  slug,
  shortDescription,
  description,
  pricingInfo,
  imagePath,
  isFeatured = false,
  isActive = true,
  displayOrder = 0,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("categoryId", categoryId)
    .input("name", name)
    .input("slug", slug)
    .input("shortDescription", shortDescription || null)
    .input("description", description || null)
    .input("pricingInfo", pricingInfo || null)
    .input("imagePath", imagePath || null)
    .input("isFeatured", isFeatured ? 1 : 0)
    .input("isActive", isActive ? 1 : 0)
    .input("displayOrder", displayOrder)
    .query(`
      INSERT INTO services (
        category_id,
        name,
        slug,
        short_description,
        description,
        pricing_info,
        image_path,
        is_featured,
        is_active,
        display_order
      )
      OUTPUT
        INSERTED.id,
        INSERTED.category_id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.short_description,
        INSERTED.description,
        INSERTED.pricing_info,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.display_order,
        INSERTED.created_at,
        INSERTED.updated_at
      VALUES (
        @categoryId,
        @name,
        @slug,
        @shortDescription,
        @description,
        @pricingInfo,
        @imagePath,
        @isFeatured,
        @isActive,
        @displayOrder
      )
    `);

  return result.recordset[0];
};

const updateService = async (
  serviceId,
  {
    categoryId,
    name,
    slug,
    shortDescription,
    description,
    pricingInfo,
    imagePath,
    isFeatured,
    isActive,
    displayOrder,
  }
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", serviceId)
    .input("categoryId", categoryId)
    .input("name", name)
    .input("slug", slug)
    .input("shortDescription", shortDescription || null)
    .input("description", description || null)
    .input("pricingInfo", pricingInfo || null)
    .input("imagePath", imagePath || null)
    .input("isFeatured", isFeatured ? 1 : 0)
    .input("isActive", isActive ? 1 : 0)
    .input("displayOrder", displayOrder)
    .query(`
      UPDATE services
      SET
        category_id = @categoryId,
        name = @name,
        slug = @slug,
        short_description = @shortDescription,
        description = @description,
        pricing_info = @pricingInfo,
        image_path = COALESCE(@imagePath, image_path),
        is_featured = @isFeatured,
        is_active = @isActive,
        display_order = @displayOrder,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.category_id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.short_description,
        INSERTED.description,
        INSERTED.pricing_info,
        INSERTED.image_path,
        INSERTED.is_featured,
        INSERTED.is_active,
        INSERTED.image_path,
        INSERTED.display_order,
        INSERTED.created_at,
        INSERTED.updated_at
      WHERE id = @serviceId
    `);

  return result.recordset[0] || null;
};
const deleteService = async (serviceId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", serviceId)
    .query(`
      DELETE FROM services
      OUTPUT
        DELETED.id,
        DELETED.name,
        DELETED.slug
      WHERE id = @serviceId
    `);

  return result.recordset[0] || null;
};
const updateServiceStatus = async (serviceId, isActive) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", serviceId)
    .input("isActive", isActive ? 1 : 0)
    .query(`
      UPDATE services
      SET
        is_active = @isActive,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.is_active,
        INSERTED.updated_at
      WHERE id = @serviceId
    `);

  return result.recordset[0] || null;
};
const updateServiceFeatured = async (
  serviceId,
  isFeatured
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", serviceId)
    .input("isFeatured", isFeatured ? 1 : 0)
    .query(`
      UPDATE services
      SET
        is_featured = @isFeatured,
        updated_at = SYSDATETIME()
      OUTPUT
        INSERTED.id,
        INSERTED.name,
        INSERTED.slug,
        INSERTED.is_featured,
        INSERTED.updated_at
      WHERE id = @serviceId
    `);

  return result.recordset[0] || null;
};
const getPublicServices = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      s.id,
      s.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      s.name,
      s.slug,
      s.short_description,
      s.description,
      s.pricing_info,
      s.image_path,
      s.is_featured,
      s.display_order
    FROM services s
    INNER JOIN service_categories sc
      ON s.category_id = sc.id
    WHERE
      s.is_active = 1
      AND sc.is_active = 1
    ORDER BY
      s.display_order ASC,
      s.id ASC
  `);

  return result.recordset;
};

const getFeaturedServices = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      s.id,
      s.category_id,
      sc.name AS category_name,
      sc.slug AS category_slug,
      s.name,
      s.slug,
      s.short_description,
      s.description,
      s.pricing_info,
      s.image_path,
      s.is_featured,
      s.display_order
    FROM services s
    INNER JOIN service_categories sc
      ON s.category_id = sc.id
    WHERE
      s.is_active = 1
      AND s.is_featured = 1
      AND sc.is_active = 1
    ORDER BY
      s.display_order ASC,
      s.id ASC
  `);

  return result.recordset;
};

const getServiceBySlug = async (slug) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("slug", slug)
    .query(`
      SELECT
        s.id,
        s.category_id,
        sc.name AS category_name,
        sc.slug AS category_slug,
        s.name,
        s.slug,
        s.short_description,
        s.description,
        s.pricing_info,
        s.image_path,
        s.is_featured,
        s.display_order
      FROM services s
      INNER JOIN service_categories sc
        ON s.category_id = sc.id
      WHERE
        s.slug = @slug
        AND s.is_active = 1
        AND sc.is_active = 1
    `);

  return result.recordset[0] || null;
};

const getServicesByCategorySlug = async (categorySlug) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("categorySlug", categorySlug)
    .query(`
      SELECT
        s.id,
        s.category_id,
        sc.name AS category_name,
        sc.slug AS category_slug,
        s.name,
        s.slug,
        s.short_description,
        s.description,
        s.pricing_info,
        s.image_path,
        s.is_featured,
        s.display_order
      FROM services s
      INNER JOIN service_categories sc
        ON s.category_id = sc.id
      WHERE
        sc.slug = @categorySlug
        AND s.is_active = 1
        AND sc.is_active = 1
      ORDER BY
        s.display_order ASC,
        s.id ASC
    `);

  return result.recordset;
};
const getServiceById = async (serviceId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", serviceId)
    .query(`
      SELECT
        id,
        name,
        slug,
        image_path
      FROM services
      WHERE id = @serviceId
    `);

  return result.recordset[0] || null;
};
module.exports = {
  getAllServices,
    createService,
    updateService,
    deleteService,
    updateServiceStatus,
    updateServiceFeatured,
    getPublicServices,
    getFeaturedServices,
    getServiceBySlug,
    getServicesByCategorySlug,
    getServiceById

    
};