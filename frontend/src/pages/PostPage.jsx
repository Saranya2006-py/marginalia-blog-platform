import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { postsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import CommentSection from '../components/CommentSection';
import './PostPage.css';

function formatDate(dateStr) {
  const d = new Date(dateStr.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function PostPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liking, setLiking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    postsApi
      .getBySlug(slug)
      .then((data) => {
        if (!cancelled) setPost(data.post);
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
  }, [slug]);

  async function handleLike() {
    if (!user) {
      navigate('/login');
      return;
    }
    setLiking(true);
    try {
      const result = await postsApi.toggleLike(post.id);
      setPost((p) => ({ ...p, likedByViewer: result.liked, likeCount: result.likeCount }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLiking(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this post permanently? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await postsApi.remove(post.id);
      navigate('/my-posts');
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <span className="spinner" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container" style={{ padding: '60px 24px' }}>
        <div className="error-banner">{error || 'Post not found.'}</div>
        <Link to="/" className="btn btn-ghost btn-sm">← Back to all posts</Link>
      </div>
    );
  }

  const isAuthor = user && user.id === post.author.id;

  return (
    <article className="container post-page">
      {!post.published && <div className="post-page-draft-banner">This post is a draft — only you can see it.</div>}

      <header className="post-page-header">
        <div className="post-page-tags">
          {post.tags.map((tag) => (
            <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`} className="tag-pill">
              {tag}
            </Link>
          ))}
        </div>
        <h1 className="post-page-title">{post.title}</h1>

        <div className="post-page-byline">
          <Avatar username={post.author.username} color={post.author.avatarColor} size={40} />
          <div>
            <div className="post-page-author">{post.author.username}</div>
            <div className="post-page-date">
              {formatDate(post.createdAt)}
              {post.updatedAt !== post.createdAt && ' (edited)'}
            </div>
          </div>
        </div>

        {isAuthor && (
          <div className="post-page-author-actions">
            <Link to={`/edit-post/${post.id}`} className="btn btn-ghost btn-sm">Edit</Link>
            <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        )}
      </header>

      <div className="post-page-content">
        {post.content.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      <div className="post-page-engagement">
        <button
          className={`post-page-like ${post.likedByViewer ? 'liked' : ''}`}
          onClick={handleLike}
          disabled={liking}
        >
          <span className="post-page-like-icon">{post.likedByViewer ? '♥' : '♡'}</span>
          {post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}
        </button>
      </div>

      <CommentSection postId={post.id} postAuthorId={post.author.id} />
    </article>
  );
}
