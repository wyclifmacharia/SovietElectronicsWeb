const fs = require("fs");
const path = require("path");

const deleteFile = (filePath) => {
  try {
    if (!filePath) {
      return;
    }

    const normalizedPath = filePath.replace(/^\/+/, "");

    const absolutePath = path.join(
      __dirname,
      "../../",
      normalizedPath
    );

    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }
  } catch (error) {
    console.error(
      "Failed to delete file:",
      error.message
    );
  }
};

module.exports = deleteFile;