const fs = require("fs/promises");
const path = require("path");




const galleryDirectory = path.resolve(
  __dirname,
  "../../uploads/gallery"
);

const deleteGalleryImage = async (imagePath) => {
  if (
    typeof imagePath !== "string" ||
    !imagePath.startsWith("/uploads/gallery/")
  ) {
    return false;
  }

  const filename = imagePath.replace(
    "/uploads/gallery/",
    ""
  );

  // Only allow simple image filenames
  if (
    !/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(
      filename
    )
  ) {
    console.warn(
      "Unsafe gallery image filename:",
      filename
    );

    return false;
  }

  const absolutePath = path.resolve(
    galleryDirectory,
    filename
  );

  // Ensure deletion cannot escape gallery folder
  if (path.dirname(absolutePath) !== galleryDirectory) {
    return false;
  }

  try {
    await fs.unlink(absolutePath);

    console.log(
      "Gallery image deleted:",
      filename
    );

    return true;

  } catch (error) {
    if (error.code === "ENOENT") {
      console.warn(
        "Gallery image already missing:",
        filename
      );

      return false;
    }

    console.error(
      "Gallery image deletion failed:",
      error.message
    );

    return false;
  }
};

module.exports = deleteGalleryImage;