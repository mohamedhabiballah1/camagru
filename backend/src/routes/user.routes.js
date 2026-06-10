const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/user.controller");
const auth     = require("../middlewares/auth.middleware");
const { validateCsrf } = require("../middlewares/csrf.middleware");

router.get("/profile",          auth, ctrl.getProfile);
router.put("/update",           auth, validateCsrf, ctrl.updateUser);
router.post("/change-password", auth, validateCsrf, ctrl.changePassword);
router.put("/preferences",      auth, validateCsrf, ctrl.updatePreferences);

module.exports = router;
