const fs = require("fs/promises");
const path = require("path");

const projectUploadDirectory = path.resolve(
  __dirname,
  "../../uploads/projects"
);

const cleanupFailedProjectUpload = (
  req,
  res,
  next
) => {
  let handled = false;

  const cleanup = async () => {
    if (handled) return;
    handled = true;

    // Keep images already committed to SQL Server.
    if (!req.file || req.projectImageCommitted) {
      return;
    }

    const filePath = path.resolve(req.file.path);

    // Restrict cleanup to the project upload directory.
    if (
      path.dirname(filePath) !== projectUploadDirectory
    ) {
      return;
    }

    try {
      await fs.unlink(filePath);

      console.log(
        "Failed project upload cleaned up:",
        req.file.filename
      );
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error(
          "Project image cleanup failed:",
          error.message
        );
      }
    }
  };

  res.once("finish", cleanup);
  res.once("close", cleanup);

  next();
};

module.exports = cleanupFailedProjectUpload;