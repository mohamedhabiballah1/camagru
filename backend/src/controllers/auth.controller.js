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
    
}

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


module.exports = {
    register,
    login,
    checkUsername,
};