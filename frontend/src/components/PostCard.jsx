import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import './PostCard.css';

function formatDate(dateStr) {
  const d = new Date(dateStr.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function PostCard({ post }) {
  return (
    <article className="post-card">
      <div className="post-card-meta">
        <Avatar username={post.author.username} color={post.author.avatarColor} size={24} />
        <span className="post-card-author">{post.author.username}</span>
        <span className="post-card-dot">&middot;</span>
        <time className="post-card-date">{formatDate(post.createdAt)}</time>
        {!post.published && <span className="post-card-draft">Draft</span>}
      </div>

      <h2 className="post-card-title">
        <Link to={`/posts/${post.slug}`}>{post.title}</Link>
      </h2>

      {post.excerpt && <p className="post-card-excerpt">{post.excerpt}</p>}

      <div className="post-card-footer">
        <div className="post-card-tags">
          {post.tags.map((tag) => (
            <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`} className="tag-pill">
              {tag}
            </Link>
          ))}
        </div>
        <div className="post-card-stats">
          <span title="Likes">♥ {post.likeCount}</span>
          <span title="Comments">✎ {post.commentCount}</span>
        </div>
      </div>
    </article>
  );
}
