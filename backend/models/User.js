const db = require('../config/db');

const UserModel = {
  create({ username, email, passwordHash, avatarColor }) {
    const stmt = db.prepare(`
      INSERT INTO users (username, email, password_hash, avatar_color)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(username, email, passwordHash, avatarColor);
    return UserModel.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`
      SELECT id, username, email, bio, avatar_color, created_at
      FROM users WHERE id = ?
    `).get(id);
  },

  findByEmail(email) {
    return db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
  },

  findByUsername(username) {
    return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
  },

  updateProfile(id, { bio, avatarColor }) {
    db.prepare(`
      UPDATE users SET bio = COALESCE(?, bio), avatar_color = COALESCE(?, avatar_color)
      WHERE id = ?
    `).run(bio, avatarColor, id);
    return UserModel.findById(id);
  },

  publicProfile(user) {
    if (!user) return null;
    const { password_hash, ...rest } = user;
    return rest;
  }
};

module.exports = UserModel;
