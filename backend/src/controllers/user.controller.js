const pool = require("../utils/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendMail = require("../utils/mailer");

const updateUser = async (req, res) => {
    const { username, email } = req.body;
    const userId = req.user.id; // get from JWT middleware
  
    if (!username || !email) return res.status(400).json({ message: "All fields required" });
  
    try {
      const result = await pool.query(
        "UPDATE users SET username = $1, email = $2 WHERE id = $3 RETURNING id, username, email",
        [username, email, userId]
      );
  
      res.json({ message: "Updated successfully", data: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
};

// POST /api/user/change-password
const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
  
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "All fields required" });
    }
  
    try {
      const userRes = await pool.query("SELECT password FROM users WHERE id=$1", [userId]);
      const user = userRes.rows[0];
  
      const match = bcrypt.compareSync(currentPassword, user.password);
      if (!match) return res.status(400).json({ message: "Current password incorrect" });
  
      const hashedPassword = bcrypt.hashSync(newPassword, 10);
      await pool.query("UPDATE users SET password=$1 WHERE id=$2", [hashedPassword, userId]);
  
      res.json({ message: "Password updated successfully" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
};

  
module.exports = {
    updateUser,
    changePassword
};