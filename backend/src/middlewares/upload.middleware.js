const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const ALLOWED_EXT  = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
const MAX_SIZE     = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME.includes(file.mimetype) || !ALLOWED_EXT.includes(ext)) {
    return cb(new Error("Invalid file type. Only JPEG, PNG, GIF, WEBP allowed."));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

module.exports = upload;
