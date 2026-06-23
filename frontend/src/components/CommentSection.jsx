import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { commentsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Comment from './Comment';
import './CommentSection.css';

function countAll(comments) {
  let count = 0;
  for (const c of comments) {
    count += 1 + countAll(c.replies || []);
  }
  return count;
}

export default function CommentSection({ postId, postAuthorId }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    commentsApi
      .list(postId)
      .then((data) => {
        if (!cancelled) setComments(data.comments);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function refresh() {
    const data = await commentsApi.list(postId);
    setComments(data.comments);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await commentsApi.create(postId, { content: newComment.trim() });
      setNewComment('');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(parentId, content) {
    await commentsApi.create(postId, { content, parentId });
    await refresh();
  }

  async function handleEdit(commentId, content) {
    await commentsApi.update(commentId, content);
    await refresh();
  }

  async function handleDelete(commentId) {
    if (!window.confirm('Delete this comment? This cannot be undone.')) return;
    await commentsApi.remove(commentId);
    await refresh();
  }

  const total = countAll(comments);

  return (
    <section className="comment-section">
      <h3 className="comment-section-heading">
        <span className="eyebrow">Marginalia</span>
        <span className="comment-section-count">{total} {total === 1 ? 'note' : 'notes'} in the margins</span>
      </h3>

      {user ? (
        <form onSubmit={handleSubmit} className="comment-new-form">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Leave a note in the margin..."
            rows={3}
          />
          <div className="comment-new-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting || !newComment.trim()}>
              {submitting ? 'Posting...' : 'Post note'}
            </button>
          </div>
        </form>
      ) : (
        <p className="comment-login-prompt">
          <Link to="/login">Log in</Link> to leave a note.
        </p>
      )}

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="comment-loading"><span className="spinner" /> Loading notes...</div>
      ) : comments.length === 0 ? (
        <p className="comment-empty">No notes yet. Be the first to write in the margin.</p>
      ) : (
        <div className="comment-list">
          {comments.map((c) => (
            <Comment
              key={c.id}
              comment={c}
              postAuthorId={postAuthorId}
              onReply={handleReply}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
