const pool = require("../utils/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const register = async (req, res) => {
    const {email, username, password} = req.body;
 
    if (!email || !username || !password) {
        console.log("Registration failed: Missing fields");
        return res.status(400).json({message: "All fields are required."});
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

        const hashedPassword = await bcrypt.hashSync(password, 10);

        const result =  await pool.query(
            "INSERT INTO users (email, username, password) VALUES ($1, $2, $3) RETURNING id",
            [email, username, hashedPassword]
        );

        console.log(`Registering user: ${username} with email: ${email}`);

        res.status(201).json({
            message: "User registered successfully",
            data: result.rows[0],
        });

    } catch (error) {
        console.error("Error during registration:", error);
        return res.status(500).json({message: "Internal server error."});
    }
    // res.status(201).json({message: "User registered successfully."});
}

const login = async (req, res) => {
    const { email, password } = req.body;
  
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
  
    try {
      const poolResult = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
      );
  
      if (poolResult.rows.length === 0) {
        return res.status(400).json({ message: "Invalid email or password." });
      }
  
      const user = poolResult.rows[0];
      const passwordMatch = bcrypt.compareSync(password, user.password);
      if (!passwordMatch) {
        return res.status(400).json({ message: "Invalid email or password." });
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

module.exports = {
    register,
    login,
};