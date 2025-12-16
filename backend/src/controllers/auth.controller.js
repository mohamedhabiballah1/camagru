const pool = require("../utils/db");
const bcrypt = require("bcrypt");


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

module.exports = {
    register,
};