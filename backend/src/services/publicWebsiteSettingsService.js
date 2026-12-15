const { getPool } = require("../config/db");

// =============================================
// GET PUBLISHED WEBSITE SETTINGS
// =============================================

const getPublishedWebsiteSettings = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT TOP (1)

      business_name AS businessName,

      tagline,

      about_summary AS aboutSummary,

      about_description AS aboutDescription,

      contact_email AS contactEmail,

      contact_phone AS contactPhone,

      whatsapp_phone AS whatsappPhone,

      address_line AS addressLine,

      city,

      country,

      business_hours AS businessHours,

      facebook_url AS facebookUrl,

      instagram_url AS instagramUrl,

      linkedin_url AS linkedinUrl,

      logo_url AS logoUrl,

      favicon_url AS faviconUrl,

      footer_text AS footerText

    FROM dbo.website_settings

    WHERE id = 1
      AND is_published = 1;
  `);

  return result.recordset[0] || null;
};

module.exports = {
  getPublishedWebsiteSettings,
};