const fs = require("fs/promises");
const path = require("path");

const uploadDirectory = path.resolve(
  __dirname,
  "../../uploads/services"
);

const cleanupFailedServiceUpload = (
  req,
  res,
  next
) => {
  res.once("finish", async () => {
    // Successful request: retain uploaded image
    if (res.statusCode < 400 || !req.file) {
      return;
    }

    const filePath = path.resolve(req.file.path);

    // Only delete files from the service upload folder
    const relativePath = path.relative(
      uploadDirectory,
      filePath
    );

    if (
      !relativePath ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return;
    }

    try {
      await fs.unlink(filePath);

      console.log(
        "Failed upload cleaned up:",
        req.file.filename
      );
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error(
          "Upload cleanup failed:",
          error.message
        );
      }
    }
  });

  next();
};

module.exports = cleanupFailedServiceUpload;