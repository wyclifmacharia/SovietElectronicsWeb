const { sql, getPool } = require("../config/db");

// ============================================
// ALLOWED SETTINGS FIELDS
// ============================================

const EDITABLE_FIELDS = Object.freeze({
  businessName: {
    column: "business_name",
    max: 160,
  },
  tagline: {
    column: "tagline",
    max: 300,
  },
  aboutSummary: {
    column: "about_summary",
    max: 1000,
  },
  aboutDescription: {
    column: "about_description",
    max: 10000,
  },
  contactEmail: {
    column: "contact_email",
    max: 254,
  },
  contactPhone: {
    column: "contact_phone",
    max: 40,
  },
  whatsappPhone: {
    column: "whatsapp_phone",
    max: 40,
  },
  addressLine: {
    column: "address_line",
    max: 300,
  },
  city: {
    column: "city",
    max: 120,
  },
  country: {
    column: "country",
    max: 120,
  },
  businessHours: {
    column: "business_hours",
    max: 500,
  },
  facebookUrl: {
    column: "facebook_url",
    max: 500,
  },
  instagramUrl: {
    column: "instagram_url",
    max: 500,
  },
  linkedinUrl: {
    column: "linkedin_url",
    max: 500,
  },
  footerText: {
    column: "footer_text",
    max: 500,
  },
});

// ============================================
// SELECT COMPANY PROFILE
// ============================================

const SELECT_SETTINGS = `
  SELECT
    id,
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
    footer_text AS footerText,
    is_published AS isPublished,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM dbo.website_settings
`;

const getAdminWebsiteSettings = async () => {
  const result = await getPool()
    .request()
    .query(`${SELECT_SETTINGS} WHERE id = 1;`);

  return result.recordset[0] || null;
};

// ============================================
// LOCK THE SETTINGS ROW TRANSACTIONALLY
// ============================================

const withLockedSettings = async (callback) => {
  const transaction = new sql.Transaction(getPool());

  await transaction.begin();

  try {
    const result = await new sql.Request(transaction)
      .query(`
        ${SELECT_SETTINGS}
        WITH (UPDLOCK, HOLDLOCK)
        WHERE id = 1;
      `);

    const current = result.recordset[0] || null;

    const response = await callback(
      transaction,
      current
    );

    await transaction.commit();

    return response;

  } catch (error) {
    try {
      await transaction.rollback();
    } catch (_) {
      // SQL Server may have already rolled back.
    }

    throw error;
  }
};

// ============================================
// CHECK PUBLICATION REQUIREMENTS
// ============================================

const getMissingPublicationFields = (settings) => {
  const missing = [];

  if (!settings.businessName?.trim()) {
    missing.push("businessName");
  }

  if (!settings.aboutSummary?.trim()) {
    missing.push("aboutSummary");
  }

  if (
    !settings.contactEmail?.trim() &&
    !settings.contactPhone?.trim()
  ) {
    missing.push("contactEmail or contactPhone");
  }

  return missing;
};

// ============================================
// UPDATE COMPANY SETTINGS
// ============================================

const updateAdminWebsiteSettings = async (changes) => {
  return withLockedSettings(
    async (transaction, current) => {
      if (!current) {
        return { outcome: "NOT_FOUND" };
      }

      const changedKeys = Object.keys(changes)
        .filter((key) => current[key] !== changes[key]);

      if (changedKeys.length === 0) {
        return {
          outcome: "UNCHANGED",
          settings: current,
        };
      }

      const prospective = {
        ...current,
        ...changes,
      };

      // Do not permit a published profile
      // to become incomplete through PATCH.
      if (current.isPublished) {
        const missing =
          getMissingPublicationFields(prospective);

        if (missing.length > 0) {
          return {
            outcome: "INCOMPLETE",
            missingFields: missing,
          };
        }
      }

      const request = new sql.Request(transaction);

      const assignments = changedKeys.map(
        (key, index) => {
          const config = EDITABLE_FIELDS[key];

          if (!config) {
            throw new Error(
              "Unsupported website settings field"
            );
          }

          const parameter = `value${index}`;

          const type = key === "aboutDescription"
            ? sql.NVarChar(sql.MAX)
            : sql.NVarChar(config.max);

          request.input(
            parameter,
            type,
            changes[key]
          );

          return `${config.column} = @${parameter}`;
        }
      );

      await request.query(`
        UPDATE dbo.website_settings
        SET
          ${assignments.join(",\n          ")},
          updated_at = SYSUTCDATETIME()
        WHERE id = 1;
      `);

      const updatedResult =
        await new sql.Request(transaction)
          .query(`${SELECT_SETTINGS} WHERE id = 1;`);

      return {
        outcome: "UPDATED",
        settings: updatedResult.recordset[0],
      };
    }
  );
};

// ============================================
// PUBLISH OR UNPUBLISH THE PROFILE
// ============================================

const setWebsitePublication = async (isPublished) => {
  return withLockedSettings(
    async (transaction, current) => {
      if (!current) {
        return { outcome: "NOT_FOUND" };
      }

      if (Boolean(current.isPublished) === isPublished) {
        return {
          outcome: "UNCHANGED",
          settings: current,
        };
      }

      if (isPublished) {
        const missing =
          getMissingPublicationFields(current);

        if (missing.length > 0) {
          return {
            outcome: "INCOMPLETE",
            missingFields: missing,
          };
        }
      }

      await new sql.Request(transaction)
        .input("isPublished", sql.Bit, isPublished)
        .query(`
          UPDATE dbo.website_settings
          SET
            is_published = @isPublished,
            updated_at = SYSUTCDATETIME()
          WHERE id = 1;
        `);

      const updatedResult =
        await new sql.Request(transaction)
          .query(`${SELECT_SETTINGS} WHERE id = 1;`);

      return {
        outcome: "UPDATED",
        settings: updatedResult.recordset[0],
      };
    }
  );
};

module.exports = {
  EDITABLE_FIELDS,
  getAdminWebsiteSettings,
  updateAdminWebsiteSettings,
  setWebsitePublication,
};