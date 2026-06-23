import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import './Comment.css';

function formatRelative(dateStr) {
  const date = new Date(dateStr.replace(' ', 'T') + 'Z');
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Comment({ comment, postAuthorId, depth = 0, onReply, onEdit, onDelete }) {
  const { user } = useAuth();
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editText, setEditText] = useState(comment.content);
  const [submitting, setSubmitting] = useState(false);

  const canModify = user && (user.id === comment.author.id || user.id === postAuthorId);
  const isOwnComment = user && user.id === comment.author.id;

  async function handleReplySubmit(e) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setReplying(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editText.trim()) return;
    setSubmitting(true);
    try {
      await onEdit(comment.id, editText.trim());
      setEditing(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`comment depth-${Math.min(depth, 3)}`}>
      <div className="comment-tick" aria-hidden="true" />
      <div className="comment-body">
        <div className="comment-head">
          <Avatar username={comment.author.username} color={comment.author.avatarColor} size={22} />
          <span className="comment-author">{comment.author.username}</span>
          {comment.author.id === postAuthorId && <span className="comment-author-badge">author</span>}
          <span className="comment-dot">&middot;</span>
          <time className="comment-time">{formatRelative(comment.createdAt)}</time>
        </div>

        {editing ? (
          <form onSubmit={handleEditSubmit} className="comment-edit-form">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={3}
              autoFocus
            />
            <div className="comment-form-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                Save
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditing(false);
                  setEditText(comment.content);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <p className="comment-text">{comment.content}</p>
        )}

        {!editing && (
          <div className="comment-actions">
            {user && (
              <button className="comment-action-btn" onClick={() => setReplying((r) => !r)}>
                Reply
              </button>
            )}
            {isOwnComment && (
              <button className="comment-action-btn" onClick={() => setEditing(true)}>
                Edit
              </button>
            )}
            {canModify && (
              <button
                className="comment-action-btn comment-action-danger"
                onClick={() => onDelete(comment.id)}
              >
                Delete
              </button>
            )}
          </div>
        )}

        {replying && (
          <form onSubmit={handleReplySubmit} className="comment-reply-form">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.author.username}...`}
              rows={2}
              autoFocus
            />
            <div className="comment-form-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting || !replyText.trim()}>
                {submitting ? 'Posting...' : 'Post reply'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplying(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="comment-replies">
            {comment.replies.map((reply) => (
              <Comment
                key={reply.id}
                comment={reply}
                postAuthorId={postAuthorId}
                depth={depth + 1}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
