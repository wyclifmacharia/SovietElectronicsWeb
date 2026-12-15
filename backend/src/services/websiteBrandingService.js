const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");

const { sql, getPool } = require("../config/db");

const BRANDING_DIR = path.resolve(
  __dirname,
  "../../uploads/branding"
);

const PUBLIC_PREFIX = "/uploads/branding/";

const IMAGE_CONFIG = Object.freeze({
  logo: {
    column: "logo_url",
    property: "logoUrl",
    extension: "webp",
  },

  favicon: {
    column: "favicon_url",
    property: "faviconUrl",
    extension: "png",
  },
});

// ============================================
// ERROR HELPERS
// ============================================

const brandingError = (message, code) => {
  const error = new Error(message);
  error.code = code;
  return error;
};

const getConfig = (kind) => {
  const config = IMAGE_CONFIG[kind];

  if (!config) {
    throw new Error(
      "Unsupported branding image type"
    );
  }

  return config;
};

// ============================================
// VALIDATE AND CONVERT IMAGE
// ============================================

const processImage = async (buffer, kind) => {
  getConfig(kind);

  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length === 0 ||
    buffer.length > 2 * 1024 * 1024
  ) {
    throw brandingError(
      "Invalid image size",
      "INVALID_BRANDING_IMAGE"
    );
  }

  let metadata;

  try {
    metadata = await sharp(buffer, {
      limitInputPixels: 4096 * 4096,
      failOn: "error",
    }).metadata();
  } catch (_) {
    throw brandingError(
      "The uploaded file is not a valid image",
      "INVALID_BRANDING_IMAGE"
    );
  }

  if (
    !["jpeg", "png", "webp"].includes(
      metadata.format
    ) ||
    !Number.isInteger(metadata.width) ||
    !Number.isInteger(metadata.height) ||
    metadata.width < 1 ||
    metadata.height < 1 ||
    metadata.width > 4096 ||
    metadata.height > 4096 ||
    (metadata.pages || 1) > 1
  ) {
    throw brandingError(
      "Unsupported image format, dimensions or animation",
      "INVALID_BRANDING_IMAGE"
    );
  }

  try {
    const image = sharp(buffer, {
      limitInputPixels: 4096 * 4096,
      failOn: "error",
    }).rotate();

    if (kind === "logo") {
      return await image
        .resize({
          width: 1200,
          height: 1200,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: 82,
        })
        .toBuffer();
    }

    return await image
      .resize(64, 64, {
        fit: "contain",
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 0,
        },
      })
      .png()
      .toBuffer();

  } catch (_) {
    throw brandingError(
      "Image processing failed",
      "INVALID_BRANDING_IMAGE"
    );
  }
};

// ============================================
// DELETE ONLY OUR GENERATED BRANDING FILES
// ============================================

const isManagedBrandingUrl = (url) => {
  return (
    typeof url === "string" &&
    /^\/uploads\/branding\/(?:logo-[a-f0-9-]{36}\.webp|favicon-[a-f0-9-]{36}\.png)$/i
      .test(url)
  );
};

const removeManagedFile = async (url) => {
  if (!isManagedBrandingUrl(url)) {
    return;
  }

  const filename = path.basename(url);
  const filepath = path.join(
    BRANDING_DIR,
    filename
  );

  try {
    await fs.unlink(filepath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(
        "Branding file cleanup failed:",
        filename,
        error.message
      );
    }
  }
};

// ============================================
// READ CURRENT BRANDING URLS WITH LOCK
// ============================================

const readLockedBranding = async (transaction) => {
  const result = await new sql.Request(transaction)
    .query(`
      SELECT
        logo_url AS logoUrl,
        favicon_url AS faviconUrl
      FROM dbo.website_settings
        WITH (UPDLOCK, HOLDLOCK)
      WHERE id = 1;
    `);

  return result.recordset[0] || null;
};

// ============================================
// UPLOAD OR REPLACE BRANDING IMAGE
// ============================================

const replaceBrandImage = async (
  kind,
  inputBuffer
) => {
  const config = getConfig(kind);

  // Decode and re-encode before writing to disk.
  const processedBuffer = await processImage(
    inputBuffer,
    kind
  );

  await fs.mkdir(BRANDING_DIR, {
    recursive: true,
  });

  const filename =
    `${kind}-${crypto.randomUUID()}` +
    `.${config.extension}`;

  const filepath = path.join(
    BRANDING_DIR,
    filename
  );

  const publicUrl = PUBLIC_PREFIX + filename;

  await fs.writeFile(
    filepath,
    processedBuffer,
    { flag: "wx" }
  );

let transaction;

let committed = false;
let previousUrl = null;
let updated = null;

try {
  transaction = new sql.Transaction(getPool());
  await transaction.begin();

    const current =
      await readLockedBranding(transaction);

    if (!current) {
      throw brandingError(
        "Website settings not found",
        "SETTINGS_NOT_FOUND"
      );
    }

    previousUrl = current[config.property];

    // Database column comes from our own fixed map,
    // not from user-controlled request input.
    await new sql.Request(transaction)
      .input(
        "publicUrl",
        sql.NVarChar(500),
        publicUrl
      )
      .query(`
        UPDATE dbo.website_settings
        SET
          ${config.column} = @publicUrl,
          updated_at = SYSUTCDATETIME()
        WHERE id = 1;
      `);

    const result = await new sql.Request(transaction)
      .query(`
        SELECT
          logo_url AS logoUrl,
          favicon_url AS faviconUrl,
          updated_at AS updatedAt
        FROM dbo.website_settings
        WHERE id = 1;
      `);

    updated = result.recordset[0];

    await transaction.commit();
    committed = true;

  } catch (error) {
    if (!committed) {
      try {
        await transaction.rollback();
      } catch (_) {
        // Transaction may already be rolled back.
      }

      // Remove the new file if the database
      // update did not complete.
      await removeManagedFile(publicUrl);
    }

    throw error;
  }

  // Remove the previous generated image only
  // AFTER the database transaction commits.
  await removeManagedFile(previousUrl);

  return {
    outcome: "UPDATED",
    imageUrl: publicUrl,
    settings: updated,
  };
};

// ============================================
// REMOVE LOGO OR FAVICON
// ============================================

const deleteBrandImage = async (kind) => {
  const config = getConfig(kind);

  const transaction = new sql.Transaction(
    getPool()
  );

  let committed = false;
  let previousUrl = null;
  let updated = null;

  try {
    await transaction.begin();

    const current =
      await readLockedBranding(transaction);

    if (!current) {
      await transaction.rollback();

      return {
        outcome: "NOT_FOUND",
      };
    }

    previousUrl = current[config.property];

    if (!previousUrl) {
      await transaction.commit();
      committed = true;

      return {
        outcome: "UNCHANGED",
        settings: current,
      };
    }

    await new sql.Request(transaction).query(`
      UPDATE dbo.website_settings
      SET
        ${config.column} = NULL,
        updated_at = SYSUTCDATETIME()
      WHERE id = 1;
    `);

    const result = await new sql.Request(transaction)
      .query(`
        SELECT
          logo_url AS logoUrl,
          favicon_url AS faviconUrl,
          updated_at AS updatedAt
        FROM dbo.website_settings
        WHERE id = 1;
      `);

    updated = result.recordset[0];

    await transaction.commit();
    committed = true;

  } catch (error) {
    if (!committed) {
      try {
        await transaction.rollback();
      } catch (_) {
        // Transaction may already be rolled back.
      }
    }

    throw error;
  }

  await removeManagedFile(previousUrl);

  return {
    outcome: "UPDATED",
    settings: updated,
  };
};

module.exports = {
  replaceBrandImage,
  deleteBrandImage,
};