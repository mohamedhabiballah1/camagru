const pool = require("../utils/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendMail = require("../utils/mailer");


const register = async (req, res) => {
    const { email, username, password } = req.body;

    if (!email || !username || !password) {
        return res.status(400).json({ message: "All fields are required." });
    }

    try {
        const existing = await pool.query(
            "SELECT * FROM users WHERE email = $1 OR username = $2",
            [email, username]
        );

        if (existing.rows.length > 0) {
            const existingUser = existing.rows[0];
            let message = "";
            if (existingUser.email === email && existingUser.username === username) {
                message = "Email and username already exist";
            } else if (existingUser.email === email) {
                message = "Email already exists";
            } else {
                message = "Username already exists";
            }
            return res.status(400).json({ message });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        const verificationToken = crypto.randomBytes(32).toString("hex");

        const result = await pool.query(
            `INSERT INTO users (email, username, password, verification_token)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [email, username, hashedPassword, verificationToken]
        );

        console.log(`Registering user: ${username} with email: ${email}`);
        const verifyLink = `${process.env.FRONTEND_URL}/verify.html?token=${verificationToken}`;
        console.log("Sending verification email to:", email);

        await sendMail({
            to: email,
            subject: "Verify your Camagru account",
            html: `
                <h2>Welcome to Camagru 👋</h2>
                <p>Please verify your email to activate your account:</p>
                <a href="${verifyLink}">Verify my account</a>
            `
        });

        res.status(201).json({
            message: "User registered successfully. Please check your email to verify your account.",
            data: result.rows[0],
        });

    } catch (error) {
        console.error("Error during registration:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};

const login = async (req, res) => {
    const { username, password } = req.body;
  
    if (!username || !password) {
      return res.status(400).json({ message: "Password required." });
    }
  
    try {
      const poolResult = await pool.query(
        "SELECT * FROM users WHERE username = $1",
        [username]
      );
  
      if (poolResult.rows.length === 0) {
        return res.status(400).json({ message: "Invalid password." });
      }
  
      const user = poolResult.rows[0];
      const passwordMatch = bcrypt.compareSync(password, user.password);
      if (!passwordMatch) {
        return res.status(400).json({ message: "Invalid password." });
      }

      if (!user.verified) {
        return res.status(403).json({
          message: "Please verify your email before logging in"
        });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, username: user.username },
        process.env.JWT_SECRET, 
        { expiresIn: "1h" }     
      );
      
      console.log(`User logged in: ${user.username} with email: ${user.email}`);
  
      res.status(200).json({
        message: "Login successful",
        data: { id: user.id, email: user.email, username: user.username },
        token, 
      });
  
    } catch (error) {
      console.error("Error during login:", error);
      return res.status(500).json({ message: "Internal server error." });
    }
};


const checkUsername = async (req, res) => {
    console.log("Checking username existence");
    const {username} = req.body;

    if (!username) {
        return res.status(400).json({message: "Username is required."});
    }
    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE username = $1",
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({message: "Username not found."});
        }

        res.status(200).json({
            message: "Username exists.",
            data: { id: result.rows[0].id, username: result.rows[0].username },
        });

    } catch (error) {
        console.error("Error checking username:", error);
        return res.status(500).json({message: "Internal server error."});
    }
}

const verifyEmail = async (req, res) => {
    const { token } = req.query;
    if (!token) return res.status(400).json({ message: "Verification token missing." });
  
    console.log("Verifying email with token:", token);
  
    try {
      const result = await pool.query(
        "UPDATE users SET verified = TRUE, verification_token = NULL WHERE verification_token = $1 RETURNING id, username",
        [token]
      );
      console.log("Email verification result:", result.rows);
      if (result.rows.length === 0) {
        return res.status(400).json({ message: "Invalid or expired token." });
      }
      console.log(`User verified: ${result.rows[0].username} (ID: ${result.rows[0].id})`);
      res.status(200).json({ message: "Email verified successfully." });
      console.log("Email verified successfully.");
    } catch (error) {
      console.log("Error verifying email:", error);
      res.status(500).json({ message: "Internal server error." });
    }
};
  
const forgotPassword = async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ message: "Email is required." });
    }

    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Email not found." });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");
        const resetLink = `${process.env.FRONTEND_URL}/reset-password.html?token=${resetToken}`;

        const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

        await pool.query(
            "UPDATE users SET reset_token=$1, reset_token_expires=$2 WHERE email=$3",
            [resetToken, resetTokenExpires, email]
        );


        console.log("Sending password reset email to:", email);
        await sendMail({
            to: email,
            subject: "Camagru Password Reset",
            html: `
                <h2>Password Reset Request</h2>
                <p>Click the link below to reset your password:</p>
                <a href="${resetLink}">Reset my password</a>
                <p>This link will expire in 1 hour.</p>
            `
        });

        res.status(200).json({ message: "Password reset email sent." });

    } catch (error) {
        console.error("Error during forgot password:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};

const resetPassword = async (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
        return res.status(400).json({ message: "Token and new password are required." });
    }

    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE reset_token = $1 AND reset_token_expires > NOW()",
            [token]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ message: "Invalid or expired token." });
        }

        const hashedPassword = bcrypt.hashSync(newPassword, 10);

        await pool.query(
            "UPDATE users SET password = $1, reset_token = NULL, reset_token_expires = NULL WHERE reset_token = $2",
            [hashedPassword, token]
        );

        res.status(200).json({ message: "Password has been reset successfully." });

    } catch (error) {
        console.error("Error during password reset:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};

const checkEmail = async (req, res) => {
    console.log("Checking email existence");
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ message: "Email is required." });
    }

    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Email not found." });
        }

        res.status(200).json({
            message: "Email exists.",
            data: { id: result.rows[0].id, email: result.rows[0].email },
        });

    } catch (error) {
        console.error("Error checking email:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
}

module.exports = {
    register,
    login,
    checkUsername,
    verifyEmail,
    forgotPassword,
    resetPassword,
    checkEmail
};