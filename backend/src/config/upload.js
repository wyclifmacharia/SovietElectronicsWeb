const multer = require("multer");
const path = require("path");
const fs = require("fs");

const createUpload = (folderName) => {
  const uploadPath = path.join(
    __dirname,
    "../../uploads",
    folderName
  );

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, {
      recursive: true,
    });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
      const uniqueName =
        Date.now() +
        "-" +
        Math.round(Math.random() * 1e9);

      const extension = path.extname(
        file.originalname
      );

      cb(
        null,
        `${uniqueName}${extension.toLowerCase()}`
      );
    },
  });

  const fileFilter = (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error(
          "Only JPG, PNG and WebP images are allowed"
        )
      );
    }

    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: 5 * 1024 * 1024,
    },
  });
};

module.exports = {
  createUpload,
};