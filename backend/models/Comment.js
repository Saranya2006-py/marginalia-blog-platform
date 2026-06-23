const db = require('../config/db');

const COMMENT_SELECT = `
  SELECT
    c.id, c.content, c.post_id, c.author_id, c.parent_id, c.created_at, c.updated_at,
    u.username AS author_username, u.avatar_color AS author_avatar_color
  FROM comments c
  JOIN users u ON u.id = c.author_id
`;

const CommentModel = {
  create({ content, postId, authorId, parentId }) {
    const stmt = db.prepare(`
      INSERT INTO comments (content, post_id, author_id, parent_id)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(content, postId, authorId, parentId || null);
    return CommentModel.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`${COMMENT_SELECT} WHERE c.id = ?`).get(id);
  },

  listByPost(postId) {
    const rows = db.prepare(`
      ${COMMENT_SELECT}
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `).all(postId);

    // build nested tree: top-level comments with replies[] array
    const byId = new Map();
    rows.forEach(r => byId.set(r.id, { ...r, replies: [] }));
    const roots = [];
    rows.forEach(r => {
      const node = byId.get(r.id);
      if (r.parent_id && byId.has(r.parent_id)) {
        byId.get(r.parent_id).replies.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  },

  update(id, content) {
    db.prepare(`
      UPDATE comments SET content = ?, updated_at = datetime('now') WHERE id = ?
    `).run(content, id);
    return CommentModel.findById(id);
  },

  delete(id) {
    const info = db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    return info.changes > 0;
  }
};

module.exports = CommentModel;
