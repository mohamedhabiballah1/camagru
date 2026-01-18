const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const authMiddleware = require("../middlewares/auth.middleware");

router.put("/update", authMiddleware, userController.updateUser);
router.post("/change-password", authMiddleware, userController.changePassword);

module.exports = router;