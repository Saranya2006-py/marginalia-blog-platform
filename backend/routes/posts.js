const express = require('express');
const { body, query, validationResult } = require('express-validator');

const PostModel = require('../models/Post');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

function serializePost(post, viewerId) {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    excerpt: post.excerpt,
    coverImage: post.cover_image,
    tags: post.tags ? post.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    published: !!post.published,
    author: {
      id: post.author_id,
      username: post.author_username,
      avatarColor: post.author_avatar_color
    },
    commentCount: post.comment_count,
    likeCount: post.like_count,
    likedByViewer: PostModel.hasLiked(post.id, viewerId),
    createdAt: post.created_at,
    updatedAt: post.updated_at
  };
}

// ---------- GET /api/posts ----------
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).toInt()
  ],
  validate,
  optionalAuth,
  (req, res, next) => {
    try {
      const page = req.query.page || 1;
      const limit = req.query.limit || 10;
      const search = (req.query.search || '').trim();
      const tag = (req.query.tag || '').trim();

      const result = PostModel.list({ page, limit, search, tag });
      res.json({
        posts: result.posts.map(p => serializePost(p, req.user?.id)),
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- GET /api/posts/mine (current user's own posts incl. drafts) ----------
router.get('/mine', requireAuth, (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const result = PostModel.listByAuthorIncludingDrafts(req.user.id, { page, limit });
    res.json({
      posts: result.posts.map(p => serializePost(p, req.user.id)),
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages
      }
    });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/posts/:slug ----------
router.get('/:slug', optionalAuth, (req, res, next) => {
  try {
    const post = PostModel.findBySlug(req.params.slug);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    if (!post.published && (!req.user || req.user.id !== post.author_id)) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    res.json({ post: serializePost(post, req.user?.id) });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/posts ----------
router.post(
  '/',
  requireAuth,
  [
    body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters long'),
    body('content').trim().isLength({ min: 10 }).withMessage('Content must be at least 10 characters long'),
    body('excerpt').optional().isLength({ max: 300 }).withMessage('Excerpt must be 300 characters or fewer'),
    body('tags').optional().isString(),
    body('coverImage').optional().isString(),
    body('published').optional().isBoolean()
  ],
  validate,
  (req, res, next) => {
    try {
      const { title, content, excerpt, tags, coverImage, published } = req.body;
      const post = PostModel.create({
        title,
        content,
        excerpt,
        coverImage,
        tags,
        authorId: req.user.id,
        published: published === undefined ? true : !!published
      });
      res.status(201).json({ post: serializePost(post, req.user.id) });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- PUT /api/posts/:id ----------
router.put(
  '/:id',
  requireAuth,
  [
    body('title').optional().trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters long'),
    body('content').optional().trim().isLength({ min: 10 }).withMessage('Content must be at least 10 characters long'),
    body('excerpt').optional().isLength({ max: 300 }).withMessage('Excerpt must be 300 characters or fewer'),
    body('tags').optional().isString(),
    body('coverImage').optional().isString(),
    body('published').optional().isBoolean()
  ],
  validate,
  (req, res, next) => {
    try {
      const existing = PostModel.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Post not found.' });
      if (existing.author_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own posts.' });
      }

      const { title, content, excerpt, tags, coverImage, published } = req.body;
      const updated = PostModel.update(req.params.id, { title, content, excerpt, coverImage, tags, published });
      res.json({ post: serializePost(updated, req.user.id) });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- DELETE /api/posts/:id ----------
router.delete('/:id', requireAuth, (req, res, next) => {
  try {
    const existing = PostModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Post not found.' });
    if (existing.author_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }
    PostModel.delete(req.params.id);
    res.json({ message: 'Post deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/posts/:id/like ----------
router.post('/:id/like', requireAuth, (req, res, next) => {
  try {
    const existing = PostModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Post not found.' });
    const result = PostModel.toggleLike(req.params.id, req.user.id);
    const updated = PostModel.findById(req.params.id);
    res.json({ liked: result.liked, likeCount: updated.like_count });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
