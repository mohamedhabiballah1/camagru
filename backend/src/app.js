const express      = require("express");
const fs           = require("fs");
const path         = require("path");
const cors         = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const migrate             = require("./utils/migrate");
const { setCsrfCookie }   = require("./middlewares/csrf.middleware");

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:8080",
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Set CSRF cookie on every request
app.use(setCsrfCookie);

// Serve uploaded images
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Auto-load all route files
const routesDir = path.join(__dirname, "routes");
fs.readdirSync(routesDir).forEach((file) => {
  if (!file.endsWith(".js")) return;
  const route     = require(path.join(routesDir, file));
  const routeName = file.replace(".routes.js", "");
  app.use(`/api/${routeName}`, route);
});

// Run DB migrations then start server
migrate()
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      // Server started
    });
  })
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
