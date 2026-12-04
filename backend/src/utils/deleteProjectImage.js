const fs = require("fs/promises");
const path = require("path");

const projectUploadDirectory = path.resolve(
  __dirname,
  "../../uploads/projects"
);

const deleteProjectImage = async (imagePath) => {
  if (!imagePath) {
    return false;
  }

  const prefix = "/uploads/projects/";

  if (
    typeof imagePath !== "string" ||
    !imagePath.startsWith(prefix)
  ) {
    console.warn("Invalid project image path:", imagePath);
    return false;
  }

  const filename = imagePath.slice(prefix.length);

  // Prevent directory traversal and unwanted file deletion
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(jpg|jpeg|png|webp)$/i.test(
      filename
    )
  ) {
    console.warn("Unsafe project image filename:", filename);
    return false;
  }

  const absolutePath = path.resolve(
    projectUploadDirectory,
    filename
  );

  if (path.dirname(absolutePath) !== projectUploadDirectory) {
    return false;
  }

  try {
    await fs.unlink(absolutePath);

    console.log(
      "Old project cover image deleted:",
      filename
    );

    return true;
  } catch (error) {
    if (error.code === "ENOENT") {
      console.log("Project image already missing:", filename);
      return false;
    }

    console.error(
      "Project image deletion failed:",
      error.message
    );

    return false;
  }
};

module.exports = deleteProjectImage;