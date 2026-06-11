const path   = require("path");
const fs     = require("fs");
const sharp  = require("sharp");
const pool   = require("../utils/db");
const sendMail = require("../utils/mailer");

const UPLOADS_DIR = path.join(__dirname, "../../uploads");
const STICKERS_DIR = path.join(__dirname, "../../stickers");

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/* ── GET /api/images ─────────────────────────────────────────────────── */
const getImages = async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 5;
  const offset = (page - 1) * limit;

  try {
    const [rows, countRow] = await Promise.all([
      pool.query(
        `SELECT
           images.id,
           images.image_url,
           images.created_at,
           users.username,
           COUNT(DISTINCT likes.id)    AS likes_count,
           COUNT(DISTINCT comments.id) AS comments_count
         FROM images
         JOIN users ON users.id = images.user_id
         LEFT JOIN likes    ON likes.image_id    = images.id
         LEFT JOIN comments ON comments.image_id = images.id
         GROUP BY images.id, users.username
         ORDER BY images.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      pool.query("SELECT COUNT(*) FROM images"),
    ]);

    res.json({
      page,
      total: parseInt(countRow.rows[0].count),
      images: rows.rows,
    });
  } catch (err) {
    console.error("Error fetching images:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── GET /api/images/mine ─────────────────────────────────────────────── */
const getMyImages = async (req, res) => {
  const userId = req.user.id;
  try {
    const result = await pool.query(
      `SELECT id, image_url, created_at
       FROM images
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    res.json({ images: result.rows });
  } catch (err) {
    console.error("Error fetching user images:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── POST /api/images ─────────────────────────────────────────────────── */
const uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No image file provided." });
  }

  const stickerId = req.body.stickerId;
  if (!stickerId) {
    return res.status(400).json({ message: "No sticker selected." });
  }

  const stickerPath = path.join(STICKERS_DIR, `${stickerId}.png`);
  if (!fs.existsSync(stickerPath)) {
    return res.status(400).json({ message: "Invalid sticker." });
  }

  try {
    const filename = `${Date.now()}-${req.user.id}.jpg`;
    const outputPath = path.join(UPLOADS_DIR, filename);

    // Resize base photo to 512x512, then composite sticker on top
    const baseBuffer = await sharp(req.file.buffer)
      .resize(512, 512, { fit: "cover" })
      .png()
      .toBuffer();

    await sharp(baseBuffer)
      .composite([{ input: stickerPath, blend: "over" }])
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .jpeg({ quality: 85 })
      .toFile(outputPath);

    const imageUrl = `/uploads/${filename}`;

    const result = await pool.query(
      "INSERT INTO images (user_id, image_url, sticker_id) VALUES ($1, $2, $3) RETURNING id, image_url, created_at",
      [req.user.id, imageUrl, stickerId]
    );

    res.status(201).json({ image: result.rows[0] });
  } catch (err) {
    console.error("Error compositing image:", err);
    res.status(500).json({ message: "Server error during image processing." });
  }
};

/* ── DELETE /api/images/:id ───────────────────────────────────────────── */
const deleteImage = async (req, res) => {
  const imageId = parseInt(req.params.id);
  const userId  = req.user.id;

  try {
    const result = await pool.query(
      "SELECT * FROM images WHERE id = $1 AND user_id = $2",
      [imageId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Image not found or not yours." });
    }

    const imageUrl  = result.rows[0].image_url; // e.g. /uploads/filename.jpg
    const filePath  = path.join(UPLOADS_DIR, path.basename(imageUrl));

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await pool.query("DELETE FROM images WHERE id = $1", [imageId]);

    res.json({ message: "Image deleted." });
  } catch (err) {
    console.error("Error deleting image:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── POST /api/images/:id/like ────────────────────────────────────────── */
const toggleLike = async (req, res) => {
  const imageId = parseInt(req.params.id);
  const userId  = req.user.id;

  try {
    const existing = await pool.query(
      "SELECT id FROM likes WHERE user_id = $1 AND image_id = $2",
      [userId, imageId]
    );

    if (existing.rows.length > 0) {
      await pool.query("DELETE FROM likes WHERE user_id = $1 AND image_id = $2", [userId, imageId]);
      return res.json({ liked: false });
    }

    await pool.query(
      "INSERT INTO likes (user_id, image_id) VALUES ($1, $2)",
      [userId, imageId]
    );
    res.json({ liked: true });
  } catch (err) {
    console.error("Error toggling like:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── GET /api/images/:id/comments ────────────────────────────────────── */
const getComments = async (req, res) => {
  const imageId = parseInt(req.params.id);

  try {
    const result = await pool.query(
      `SELECT comments.id, comments.content, comments.created_at, users.username
       FROM comments
       JOIN users ON users.id = comments.user_id
       WHERE comments.image_id = $1
       ORDER BY comments.created_at ASC`,
      [imageId]
    );
    res.json({ comments: result.rows });
  } catch (err) {
    console.error("Error fetching comments:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── POST /api/images/:id/comment ────────────────────────────────────── */
const addComment = async (req, res) => {
  const imageId = parseInt(req.params.id);
  const userId  = req.user.id;
  const content = (req.body.content || "").trim();

  if (!content) {
    return res.status(400).json({ message: "Comment cannot be empty." });
  }

  if (content.length > 500) {
    return res.status(400).json({ message: "Comment too long (max 500 chars)." });
  }

  try {
    const result = await pool.query(
      `INSERT INTO comments (user_id, image_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, content, created_at`,
      [userId, imageId, content]
    );

    const commenterRes = await pool.query(
      "SELECT username FROM users WHERE id = $1",
      [userId]
    );
    const username = commenterRes.rows[0].username;

    // Email notification to image owner
    const ownerRes = await pool.query(
      `SELECT users.email, users.email_notifications, users.username
       FROM images
       JOIN users ON users.id = images.user_id
       WHERE images.id = $1`,
      [imageId]
    );

    if (ownerRes.rows.length > 0) {
      const owner = ownerRes.rows[0];
      if (owner.email_notifications && owner.email !== req.user.email) {
        sendMail({
          to: owner.email,
          subject: "New comment on your Camagru photo",
          html: `
            <p>Hi ${owner.username},</p>
            <p><strong>${username}</strong> commented on your photo:</p>
            <blockquote>${content}</blockquote>
            <p><a href="${process.env.FRONTEND_URL}">View it on Camagru</a></p>
          `,
        }).catch(() => {});
      }
    }

    res.status(201).json({
      comment: {
        ...result.rows[0],
        username,
      },
    });
  } catch (err) {
    console.error("Error adding comment:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── GET /api/images/:id/liked ───────────────────────────────────────── */
const checkLiked = async (req, res) => {
  const imageId = parseInt(req.params.id);
  const userId  = req.user.id;

  try {
    const result = await pool.query(
      "SELECT id FROM likes WHERE user_id = $1 AND image_id = $2",
      [userId, imageId]
    );
    res.json({ liked: result.rows.length > 0 });
  } catch (err) {
    console.error("Error checking like:", err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getImages,
  getMyImages,
  uploadImage,
  deleteImage,
  toggleLike,
  getComments,
  addComment,
  checkLiked,
};
