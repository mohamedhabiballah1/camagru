const pool     = require("../utils/db");
const bcrypt   = require("bcrypt");
const jwt      = require("jsonwebtoken");
const crypto   = require("crypto");
const sendMail = require("../utils/mailer");

const register = async (req, res) => {
  const { email, username, password } = req.body;

  if (!email || !username || !password) {
    return res.status(400).json({ message: "All fields are required." });
  }

  if (!/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/.test(password)) {
    return res.status(400).json({
      message: "Password must be at least 8 chars, include 1 uppercase letter and 1 number.",
    });
  }

  try {
    const existing = await pool.query(
      "SELECT email, username FROM users WHERE email = $1 OR username = $2",
      [email, username]
    );

    if (existing.rows.length > 0) {
      const u = existing.rows[0];
      let message = "Username or email already exists.";
      if (u.email === email && u.username === username) message = "Email and username already exist.";
      else if (u.email === email) message = "Email already exists.";
      else message = "Username already exists.";
      return res.status(400).json({ message });
    }

    const hashedPassword      = bcrypt.hashSync(password, 10);
    const verificationToken   = crypto.randomBytes(32).toString("hex");

    await pool.query(
      "INSERT INTO users (email, username, password, verification_token) VALUES ($1, $2, $3, $4)",
      [email, username, hashedPassword, verificationToken]
    );

    const verifyLink = `${process.env.FRONTEND_URL}/verify.html?token=${verificationToken}`;

    await sendMail({
      to: email,
      subject: "Verify your Camagru account",
      html: `
        <h2>Welcome to Camagru!</h2>
        <p>Please verify your email to activate your account:</p>
        <a href="${verifyLink}">Verify my account</a>
      `,
    });

    res.status(201).json({
      message: "Registered successfully. Please check your email to verify your account.",
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "All fields required." });
  }

  try {
    const poolResult = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    if (poolResult.rows.length === 0) {
      return res.status(400).json({ message: "Invalid credentials." });
    }

    const user = poolResult.rows[0];

    const passwordMatch = bcrypt.compareSync(password, user.password);
    if (!passwordMatch) {
      return res.status(400).json({ message: "Invalid credentials." });
    }

    if (!user.verified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.status(200).json({
      message: "Login successful",
      data: {
        id: user.id,
        email: user.email,
        username: user.username,
        email_notifications: user.email_notifications,
      },
      token,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const checkUsername = async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ message: "Username is required." });

  try {
    const result = await pool.query("SELECT id, username FROM users WHERE username = $1", [username]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Username not found." });
    }
    res.status(200).json({ message: "Username exists.", data: result.rows[0] });
  } catch (err) {
    console.error("checkUsername error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const verifyEmail = async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ message: "Verification token missing." });

  try {
    const result = await pool.query(
      "UPDATE users SET verified = TRUE, verification_token = NULL WHERE verification_token = $1 RETURNING id",
      [token]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Invalid or expired token." });
    }
    res.status(200).json({ message: "Email verified successfully." });
  } catch (err) {
    console.error("verifyEmail error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required." });

  try {
    const result = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Email not found." });
    }

    const resetToken        = crypto.randomBytes(32).toString("hex");
    const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      "UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3",
      [resetToken, resetTokenExpires, email]
    );

    const resetLink = `${process.env.FRONTEND_URL}/reset-password.html?token=${resetToken}`;

    await sendMail({
      to: email,
      subject: "Camagru Password Reset",
      html: `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password (expires in 15 minutes):</p>
        <a href="${resetLink}">Reset my password</a>
      `,
    });

    res.status(200).json({ message: "Password reset email sent." });
  } catch (err) {
    console.error("forgotPassword error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ message: "Token and new password are required." });
  }

  if (!/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
    return res.status(400).json({
      message: "Password must be at least 8 chars, include 1 uppercase letter and 1 number.",
    });
  }

  try {
    const result = await pool.query(
      "SELECT id FROM users WHERE reset_token = $1 AND reset_token_expires > NOW()",
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Invalid or expired token." });
    }

    const hashed = bcrypt.hashSync(newPassword, 10);
    await pool.query(
      "UPDATE users SET password = $1, reset_token = NULL, reset_token_expires = NULL WHERE id = $2",
      [hashed, result.rows[0].id]
    );

    res.status(200).json({ message: "Password reset successfully." });
  } catch (err) {
    console.error("resetPassword error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

const checkEmail = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required." });

  try {
    const result = await pool.query("SELECT id, email FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Email not found." });
    }
    res.status(200).json({ message: "Email exists.", data: result.rows[0] });
  } catch (err) {
    console.error("checkEmail error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
};

module.exports = {
  register,
  login,
  checkUsername,
  verifyEmail,
  forgotPassword,
  resetPassword,
  checkEmail,
};
