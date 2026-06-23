const express = require('express');
const { body, validationResult } = require('express-validator');

const CommentModel = require('../models/Comment');
const PostModel = require('../models/Post');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

function serializeComment(c) {
  return {
    id: c.id,
    content: c.content,
    postId: c.post_id,
    parentId: c.parent_id,
    author: {
      id: c.author_id,
      username: c.author_username,
      avatarColor: c.author_avatar_color
    },
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    replies: (c.replies || []).map(serializeComment)
  };
}

// ---------- GET /api/posts/:postId/comments ----------
router.get('/:postId/comments', (req, res, next) => {
  try {
    const post = PostModel.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const comments = CommentModel.listByPost(req.params.postId);
    res.json({ comments: comments.map(serializeComment) });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/posts/:postId/comments ----------
router.post(
  '/:postId/comments',
  requireAuth,
  [
    body('content').trim().isLength({ min: 1, max: 2000 }).withMessage('Comment must be 1-2000 characters long'),
    body('parentId').optional({ nullable: true }).isInt().withMessage('parentId must be a valid id')
  ],
  validate,
  (req, res, next) => {
    try {
      const post = PostModel.findById(req.params.postId);
      if (!post) return res.status(404).json({ error: 'Post not found.' });

      const { content, parentId } = req.body;

      if (parentId) {
        const parent = CommentModel.findById(parentId);
        if (!parent || String(parent.post_id) !== String(req.params.postId)) {
          return res.status(400).json({ error: 'Invalid parent comment.' });
        }
      }

      const comment = CommentModel.create({
        content,
        postId: req.params.postId,
        authorId: req.user.id,
        parentId: parentId || null
      });
      res.status(201).json({ comment: serializeComment({ ...comment, replies: [] }) });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- PUT /api/comments/:id ----------
router.put(
  '/comments/:id',
  requireAuth,
  [body('content').trim().isLength({ min: 1, max: 2000 }).withMessage('Comment must be 1-2000 characters long')],
  validate,
  (req, res, next) => {
    try {
      const existing = CommentModel.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Comment not found.' });
      if (existing.author_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own comments.' });
      }
      const updated = CommentModel.update(req.params.id, req.body.content);
      res.json({ comment: serializeComment({ ...updated, replies: [] }) });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- DELETE /api/comments/:id ----------
router.delete('/comments/:id', requireAuth, (req, res, next) => {
  try {
    const existing = CommentModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Comment not found.' });

    const post = PostModel.findById(existing.post_id);
    const isCommentAuthor = existing.author_id === req.user.id;
    const isPostAuthor = post && post.author_id === req.user.id;

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ error: 'You can only delete your own comments.' });
    }

    CommentModel.delete(req.params.id);
    res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
