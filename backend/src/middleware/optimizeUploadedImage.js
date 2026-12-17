
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");

const MIN_OPTIMIZATION_SIZE = 150 * 1024;
const MAX_DIMENSION = 1600;

const EXPECTED_FORMATS = {
  ".jpg": "jpeg",
  ".jpeg": "jpeg",
  ".png": "png",
  ".webp": "webp",
};

async function deleteIfExists(filePath) {
  if (!filePath) return;

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(
        "Upload cleanup failed:",
        error.message
      );
    }
  }
}

function invalidImageError() {
  const error = new Error(
    "Invalid image. Please upload a valid JPG, PNG or WebP file."
  );

  error.status = 400;
  error.statusCode = 400;

  return error;
}

async function optimizeUploadedImage(req, res, next) {
  if (!req.file) {
    return next();
  }

  const uploadedPath = req.file.path;
  let temporaryPath = null;

  try {
    const extension = path
      .extname(req.file.filename)
      .toLowerCase();

    const expectedFormat = EXPECTED_FORMATS[extension];

    if (!expectedFormat) {
      throw invalidImageError();
    }

    const metadata = await sharp(uploadedPath, {
      limitInputPixels: 40000000,
    }).metadata();

    if (metadata.format !== expectedFormat) {
      throw invalidImageError();
    }

    // Preserve animated images rather than flattening frames.
    if (metadata.pages && metadata.pages > 1) {
      return next();
    }

    const originalSize = (
      await fs.promises.stat(uploadedPath)
    ).size;

    if (originalSize < MIN_OPTIMIZATION_SIZE) {
      return next();
    }

    let pipeline = sharp(uploadedPath, {
      limitInputPixels: 40000000,
    })
      .rotate()
      .resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      });

    switch (expectedFormat) {
      case "jpeg":
        pipeline = pipeline.jpeg({
          quality: 78,
          mozjpeg: true,
        });
        break;

      case "png":
        pipeline = pipeline.png({
          compressionLevel: 9,
          adaptiveFiltering: true,
        });
        break;

      case "webp":
        pipeline = pipeline.webp({
          quality: 80,
          effort: 5,
        });
        break;

      default:
        throw invalidImageError();
    }

    const optimizedBuffer = await pipeline.toBuffer();

    // Never replace an image with a larger version.
    if (optimizedBuffer.length >= originalSize) {
      return next();
    }

    temporaryPath =
      uploadedPath +
      ".optimizing-" +
      crypto.randomUUID();

    await fs.promises.writeFile(
      temporaryPath,
      optimizedBuffer,
      { flag: "wx" }
    );

    // Replace only after optimization completes.
    await fs.promises.rename(
      temporaryPath,
      uploadedPath
    );

    temporaryPath = null;

    req.file.size = optimizedBuffer.length;

    console.log(
      `[IMAGE OPTIMIZED] ${req.file.filename}: ` +
      `${Math.round(originalSize / 1024)} KB -> ` +
      `${Math.round(optimizedBuffer.length / 1024)} KB`
    );

    return next();
  } catch (error) {
    console.error(
      "[IMAGE OPTIMIZATION ERROR]",
      error
    );

    // This is a newly uploaded file; no controller has
    // yet saved its database reference.
    await deleteIfExists(temporaryPath);
    await deleteIfExists(uploadedPath);

    if (error.statusCode === 400) {
      return next(error);
    }

    const processingError = new Error(
      "Unable to process uploaded image."
    );

    processingError.status = 500;
    processingError.statusCode = 500;

    return next(processingError);
  }
}

module.exports = optimizeUploadedImage;
