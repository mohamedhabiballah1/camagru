const register = (req, res) => {
    const {email, username, password} = req.body;

    if (!email || !username || !password) {
        console.log("Registration failed: Missing fields");
        return res.status(400).json({message: "All fields are required."});
    }
    console.log(`Registering user: ${username} with email: ${email}`);
    res.status(201).json({message: "User registered successfully."});
}

module.exports = {
    register,
};