const express    = require("express");
const router     = express.Router();
const ctrl       = require("../controllers/images.controller");
const auth       = require("../middlewares/auth.middleware");
const upload     = require("../middlewares/upload.middleware");
const { validateCsrf } = require("../middlewares/csrf.middleware");

// ── Static paths first ────────────────────────────────────────────────
router.get("/",     ctrl.getImages);           // GET  /api/images
router.get("/mine", auth, ctrl.getMyImages);   // GET  /api/images/mine  (auth)

router.post("/", auth, validateCsrf, upload.single("photo"), ctrl.uploadImage);  // POST /api/images

// ── Parameterised paths ───────────────────────────────────────────────
router.get("/:id/comments", ctrl.getComments);           // GET  /api/images/:id/comments (public)
router.get("/:id/liked",    auth, ctrl.checkLiked);      // GET  /api/images/:id/liked    (auth)

router.delete("/:id",          auth, validateCsrf, ctrl.deleteImage);  // DELETE /api/images/:id
router.post("/:id/like",       auth, validateCsrf, ctrl.toggleLike);   // POST   /api/images/:id/like
router.post("/:id/comment",    auth, validateCsrf, ctrl.addComment);   // POST   /api/images/:id/comment

module.exports = router;
