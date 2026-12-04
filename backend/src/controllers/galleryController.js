const {
  getAllGalleryImages,
  createGalleryImage,
  updateGalleryImage,
  replaceGalleryImage,
  deleteGalleryImageRecord,
  updateGalleryVisibility,
  updateGalleryFeatured,
  getPublicGalleryImages
} = require("../services/galleryService");
const fs = require("fs/promises");
const deleteGalleryImage = require("../utils/deleteGalleryImage");
const path = require("path");
// GET /api/admin/gallery
const listGalleryImages = async (
  req,
  res,
  next
) => {
  try {
    const images = await getAllGalleryImages();

    return res.status(200).json({
      success: true,
      count: images.length,
      images,
    });

  } catch (error) {
    next(error);
  }
};
const isValidGalleryImageFile = async (file) => {
  const extension = path.extname(
    file.filename
  ).toLowerCase();

  const handle = await fs.open(file.path, "r");

  try {
    const buffer = Buffer.alloc(12);

    const { bytesRead } = await handle.read(
      buffer,
      0,
      12,
      0
    );

    const jpeg =
      bytesRead >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;

    const png =
      bytesRead >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([
          137, 80, 78, 71, 13, 10, 26, 10
        ])
      );

    const webp =
      bytesRead >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";

    return (
      (
        (extension === ".jpg" ||
         extension === ".jpeg") &&
        file.mimetype === "image/jpeg" &&
        jpeg
      ) ||
      (
        extension === ".png" &&
        file.mimetype === "image/png" &&
        png
      ) ||
      (
        extension === ".webp" &&
        file.mimetype === "image/webp" &&
        webp
      )
    );

  } finally {
    await handle.close();
  }
};


const addGalleryImage = async (req, res, next) => {
  let imageSavedToDatabase = false;

  try {
    const {
      projectId,
      title,
      caption,
      altText,
      isFeatured,
      isActive,
      displayOrder,
    } = req.body || {};

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Gallery image file is required",
      });
    }

    // Validate actual image file signature
    if (!(await isValidGalleryImageFile(req.file))) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image file",
      });
    }

    // Validate title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid gallery title is required",
      });
    }

    // Validate optional text
    if (
      (caption != null &&
        (typeof caption !== "string" ||
         caption.length > 1000)) ||
      (altText != null &&
        (typeof altText !== "string" ||
         altText.length > 255))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid caption or alt text",
      });
    }

    // Optional project association
    const parsedProjectId =
      projectId === undefined ||
      projectId === null ||
      projectId === ""
        ? null
        : Number(projectId);

    if (
      parsedProjectId !== null &&
      (
        !Number.isSafeInteger(parsedProjectId) ||
        parsedProjectId <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    // Parse multipart boolean fields
    const parseBoolean = (value, defaultValue) => {
      if (value === undefined) return defaultValue;
      if (value === "true" || value === true) return true;
      if (value === "false" || value === false) return false;
      return null;
    };

    const featured = parseBoolean(isFeatured, false);
    const active = parseBoolean(isActive, true);

    if (featured === null || active === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid featured or active value",
      });
    }

    const parsedDisplayOrder =
      displayOrder === undefined
        ? 0
        : Number(displayOrder);

    if (
      !Number.isSafeInteger(parsedDisplayOrder) ||
      parsedDisplayOrder < 0 ||
      parsedDisplayOrder > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid display order",
      });
    }

    const imagePath =
      `/uploads/gallery/${req.file.filename}`;

    // Persist gallery image details
    const image = await createGalleryImage({
      projectId: parsedProjectId,
      title: title.trim(),
      caption: caption?.trim() || null,
      altText: altText?.trim() || null,
      imagePath,
      isFeatured: featured,
      isActive: active,
      displayOrder: parsedDisplayOrder,
    });

    // Database INSERT succeeded.
    imageSavedToDatabase = true;

    return res.status(201).json({
      success: true,
      message: "Gallery image uploaded successfully",
      image,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ?? error.originalError?.info?.number;

    if (sqlErrorNumber === 547) {
      return res.status(400).json({
        success: false,
        message: "Selected project does not exist",
      });
    }

    next(error);

  } finally {
    // Remove newly uploaded file if validation
    // or database insertion failed.
    if (req.file && !imageSavedToDatabase) {
      try {
        await fs.unlink(req.file.path);

        console.log(
          "Failed gallery upload cleaned up:",
          req.file.filename
        );
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.error(
            "Gallery cleanup failed:",
            cleanupError.message
          );
        }
      }
    }
  }
};
const editGalleryImage = async (req, res, next) => {
  try {
    const imageId = Number(req.params.id);

    // Validate gallery image ID
    if (
      !Number.isSafeInteger(imageId) ||
      imageId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image id",
      });
    }

    const {
      projectId,
      title,
      caption,
      altText,
      displayOrder,
    } = req.body || {};

    // Validate title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid gallery title is required",
      });
    }

    // Validate optional caption
    if (
      caption != null &&
      (
        typeof caption !== "string" ||
        caption.trim().length > 1000
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery caption",
      });
    }

    // Validate optional alternative text
    if (
      altText != null &&
      (
        typeof altText !== "string" ||
        altText.trim().length > 255
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery alt text",
      });
    }

    // Optional project association
    const parsedProjectId =
      projectId === undefined ||
      projectId === null ||
      projectId === ""
        ? null
        : Number(projectId);

    if (
      parsedProjectId !== null &&
      (
        !Number.isSafeInteger(parsedProjectId) ||
        parsedProjectId <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    // Validate display order
    const parsedDisplayOrder =
      displayOrder === undefined
        ? 0
        : displayOrder;

    if (
      !Number.isSafeInteger(parsedDisplayOrder) ||
      parsedDisplayOrder < 0 ||
      parsedDisplayOrder > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid display order",
      });
    }

    // Update gallery metadata in SQL Server
    const image = await updateGalleryImage(
      imageId,
      {
        projectId: parsedProjectId,
        title: title.trim(),
        caption: caption?.trim() || null,
        altText: altText?.trim() || null,
        displayOrder: parsedDisplayOrder,
      }
    );

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Gallery image updated successfully",
      image,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ??
      error.originalError?.info?.number;

    if (sqlErrorNumber === 547) {
      return res.status(400).json({
        success: false,
        message: "Selected project does not exist",
      });
    }

    next(error);
  }
};
const changeGalleryImage = async (req, res, next) => {
  let imageSavedToDatabase = false;

  try {
    const imageId = Number(req.params.id);

    // Validate gallery image ID
    if (
      !Number.isSafeInteger(imageId) ||
      imageId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image id",
      });
    }

    // Require a new image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "New gallery image is required",
      });
    }

    // Reuse our image signature validation
    if (!(await isValidGalleryImageFile(req.file))) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image file",
      });
    }

    const newImagePath =
      `/uploads/gallery/${req.file.filename}`;

    // Update SQL Server first
    const image = await replaceGalleryImage(
      imageId,
      newImagePath
    );

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    // Database update succeeded.
    // Do not delete the newly uploaded image.
    imageSavedToDatabase = true;

    // Remove old file only after SQL succeeds
    if (
      image.previous_image_path &&
      image.previous_image_path !== image.image_path
    ) {
      const deleted = await deleteGalleryImage(
        image.previous_image_path
      );

      if (!deleted) {
        console.warn(
          "Gallery updated, but old image cleanup was not confirmed:",
          image.previous_image_path
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Gallery image replaced successfully",
      image,
    });

  } catch (error) {
    next(error);

  } finally {
    // A failed update must not leave a new image behind.
    if (req.file && !imageSavedToDatabase) {
      const uploadedImagePath =
        `/uploads/gallery/${req.file.filename}`;

      await deleteGalleryImage(
        uploadedImagePath
      );
    }
  }
};
const removeGalleryImage = async (req, res, next) => {
  try {
    const imageId = Number(req.params.id);

    // Validate gallery image ID
    if (
      !Number.isSafeInteger(imageId) ||
      imageId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image id",
      });
    }

    // Delete record from SQL Server first
    const image = await deleteGalleryImageRecord(
      imageId
    );

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    // Only delete physical image after SQL succeeds
    const fileDeleted = await deleteGalleryImage(
      image.image_path
    );

    if (!fileDeleted) {
      console.warn(
        "Gallery record deleted, but physical image cleanup was not confirmed:",
        image.image_path
      );
    }

    return res.status(200).json({
      success: true,
      message: "Gallery image deleted successfully",
      image: {
        id: image.id,
        title: image.title,
        image_path: image.image_path,
      },
      fileCleanupConfirmed: fileDeleted,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ??
      error.originalError?.info?.number;

    if (sqlErrorNumber === 547) {
      return res.status(409).json({
        success: false,
        message:
          "Gallery image cannot be deleted because related records exist",
      });
    }

    next(error);
  }
};
const changeGalleryVisibility = async (
  req,
  res,
  next
) => {
  try {
    const imageId = Number(req.params.id);

    // Validate gallery image ID
    if (
      !Number.isSafeInteger(imageId) ||
      imageId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image id",
      });
    }

    const { isActive } = req.body || {};

    // Require a real JSON boolean
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    // Update gallery visibility in SQL Server
    const image = await updateGalleryVisibility(
      imageId,
      isActive
    );

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Gallery image published successfully"
        : "Gallery image unpublished successfully",
      image,
    });

  } catch (error) {
    next(error);
  }
};const changeGalleryFeatured = async (
  req,
  res,
  next
) => {
  try {
    const imageId = Number(req.params.id);

    // Validate image ID
    if (
      !Number.isSafeInteger(imageId) ||
      imageId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery image id",
      });
    }

    const { isFeatured } = req.body || {};

    // Require an actual JSON boolean
    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFeatured must be true or false",
      });
    }

    // Update featured status
    const image = await updateGalleryFeatured(
      imageId,
      isFeatured
    );

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isFeatured
        ? "Gallery image marked as featured successfully"
        : "Gallery image removed from featured successfully",
      image,
    });

  } catch (error) {
    next(error);
  }
};



module.exports = {
  listGalleryImages,
    addGalleryImage,
    editGalleryImage,
    changeGalleryImage,
    removeGalleryImage,
    changeGalleryVisibility,
    changeGalleryFeatured

};
    