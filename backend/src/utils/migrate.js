const pool = require("./db");

const migrate = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id                  SERIAL PRIMARY KEY,
      username            VARCHAR(50)  UNIQUE NOT NULL,
      email               VARCHAR(255) UNIQUE NOT NULL,
      password            VARCHAR(255) NOT NULL,
      verified            BOOLEAN DEFAULT FALSE,
      verification_token  VARCHAR(255),
      reset_token         VARCHAR(255),
      reset_token_expires TIMESTAMP,
      email_notifications BOOLEAN DEFAULT TRUE,
      created_at          TIMESTAMP DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS images (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      image_url  VARCHAR(500) NOT NULL,
      sticker_id VARCHAR(50),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS likes (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      image_id   INTEGER REFERENCES images(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(user_id, image_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      image_id   INTEGER REFERENCES images(id) ON DELETE CASCADE,
      content    TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  // Add columns that may be missing from existing installs
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN DEFAULT TRUE
  `);
  await pool.query(`
    ALTER TABLE images ADD COLUMN IF NOT EXISTS sticker_id VARCHAR(50)
  `);
};

module.exports = migrate;
