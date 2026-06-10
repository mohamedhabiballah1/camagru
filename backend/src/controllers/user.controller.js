const pool   = require("../utils/db");
const bcrypt = require("bcrypt");

/* ── GET /api/user/profile ─────────────────────────────────────────────── */
const getProfile = async (req, res) => {
  const userId = req.user.id;
  try {
    const result = await pool.query(
      "SELECT id, username, email, email_notifications FROM users WHERE id = $1",
      [userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── PUT /api/user/update ──────────────────────────────────────────────── */
const updateUser = async (req, res) => {
  const { username, email } = req.body;
  const userId = req.user.id;

  if (!username || !email) {
    return res.status(400).json({ message: "All fields required." });
  }

  try {
    const conflict = await pool.query(
      "SELECT id FROM users WHERE (username = $1 OR email = $2) AND id <> $3",
      [username, email, userId]
    );
    if (conflict.rows.length > 0) {
      return res.status(400).json({ message: "Username or email already taken." });
    }

    const result = await pool.query(
      "UPDATE users SET username = $1, email = $2 WHERE id = $3 RETURNING id, username, email",
      [username, email, userId]
    );
    res.json({ message: "Updated successfully", user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── POST /api/user/change-password ───────────────────────────────────── */
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "All fields required." });
  }

  if (!/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
    return res.status(400).json({
      message: "New password must be at least 8 chars, include 1 uppercase and 1 number.",
    });
  }

  try {
    const userRes = await pool.query("SELECT password FROM users WHERE id = $1", [userId]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const match = bcrypt.compareSync(currentPassword, userRes.rows[0].password);
    if (!match) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }

    const hashed = bcrypt.hashSync(newPassword, 10);
    await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hashed, userId]);

    res.json({ message: "Password updated successfully." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ── PUT /api/user/preferences ─────────────────────────────────────────── */
const updatePreferences = async (req, res) => {
  const { email_notifications } = req.body;
  const userId = req.user.id;

  if (typeof email_notifications !== "boolean") {
    return res.status(400).json({ message: "email_notifications must be a boolean." });
  }

  try {
    await pool.query(
      "UPDATE users SET email_notifications = $1 WHERE id = $2",
      [email_notifications, userId]
    );
    res.json({ message: "Preferences saved.", email_notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getProfile,
  updateUser,
  changePassword,
  updatePreferences,
};
