const { Pool } = require("pg");

const pool = new Pool({
  user:     process.env.DB_USER     || "camagru_user",
  host:     process.env.DB_HOST     || "db",
  database: process.env.DB_NAME     || "camagru",
  password: process.env.DB_PASSWORD || "camagru_pass",
  port:     parseInt(process.env.DB_PORT || "5432"),
});

module.exports = pool;
