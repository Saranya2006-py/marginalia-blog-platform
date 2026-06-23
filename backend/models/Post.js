const db = require('../config/db');
const slugify = require('slugify');

function makeUniqueSlug(title, excludeId = null) {
  const base = slugify(title, { lower: true, strict: true }).slice(0, 80) || 'post';
  let slug = base;
  let counter = 1;
  // ensure uniqueness
  const existsStmt = db.prepare(
    excludeId
      ? `SELECT id FROM posts WHERE slug = ? AND id != ?`
      : `SELECT id FROM posts WHERE slug = ?`
  );
  while (true) {
    const row = excludeId ? existsStmt.get(slug, excludeId) : existsStmt.get(slug);
    if (!row) break;
    counter += 1;
    slug = `${base}-${counter}`;
  }
  return slug;
}

const POST_SELECT = `
  SELECT
    p.id, p.title, p.slug, p.content, p.excerpt, p.cover_image, p.tags,
    p.published, p.author_id, p.created_at, p.updated_at,
    u.username AS author_username, u.avatar_color AS author_avatar_color,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

const PostModel = {
  create({ title, content, excerpt, coverImage, tags, authorId, published }) {
    const slug = makeUniqueSlug(title);
    const stmt = db.prepare(`
      INSERT INTO posts (title, slug, content, excerpt, cover_image, tags, author_id, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      title, slug, content, excerpt || '', coverImage || '', tags || '', authorId, published ? 1 : 0
    );
    return PostModel.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(id);
  },

  findBySlug(slug) {
    return db.prepare(`${POST_SELECT} WHERE p.slug = ?`).get(slug);
  },

  list({ page = 1, limit = 10, search = '', authorId = null, tag = '' } = {}) {
    const offset = (page - 1) * limit;
    const clauses = ['p.published = 1'];
    const params = [];

    if (search) {
      clauses.push('(p.title LIKE ? OR p.content LIKE ? OR p.tags LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (authorId) {
      clauses.push('p.author_id = ?');
      params.push(authorId);
    }
    if (tag) {
      clauses.push('p.tags LIKE ?');
      params.push(`%${tag}%`);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const rows = db.prepare(`
      ${POST_SELECT}
      ${whereSql}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    const totalRow = db.prepare(`
      SELECT COUNT(*) AS count FROM posts p ${whereSql}
    `).get(...params);

    return {
      posts: rows,
      total: totalRow.count,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalRow.count / limit))
    };
  },

  listByAuthorIncludingDrafts(authorId, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;
    const rows = db.prepare(`
      ${POST_SELECT}
      WHERE p.author_id = ?
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(authorId, limit, offset);
    const totalRow = db.prepare(`SELECT COUNT(*) AS count FROM posts WHERE author_id = ?`).get(authorId);
    return {
      posts: rows,
      total: totalRow.count,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalRow.count / limit))
    };
  },

  update(id, { title, content, excerpt, coverImage, tags, published }) {
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!existing) return null;

    let slug = existing.slug;
    if (title && title !== existing.title) {
      slug = makeUniqueSlug(title, id);
    }

    db.prepare(`
      UPDATE posts SET
        title = COALESCE(?, title),
        slug = ?,
        content = COALESCE(?, content),
        excerpt = COALESCE(?, excerpt),
        cover_image = COALESCE(?, cover_image),
        tags = COALESCE(?, tags),
        published = COALESCE(?, published),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      title ?? null,
      slug,
      content ?? null,
      excerpt ?? null,
      coverImage ?? null,
      tags ?? null,
      typeof published === 'boolean' ? (published ? 1 : 0) : null,
      id
    );

    return PostModel.findById(id);
  },

  delete(id) {
    const info = db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    return info.changes > 0;
  },

  toggleLike(postId, userId) {
    const existing = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(postId, userId);
    if (existing) {
      db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
      return { liked: false };
    } else {
      db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(postId, userId);
      return { liked: true };
    }
  },

  hasLiked(postId, userId) {
    if (!userId) return false;
    const row = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(postId, userId);
    return !!row;
  }
};

module.exports = PostModel;
