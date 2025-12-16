const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "camagru_user",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "camagru",
  password: process.env.DB_PASS || "camagru_pass",
  port: process.env.DB_PORT || 5432,
});

module.exports = pool;
