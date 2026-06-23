import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { postsApi } from '../api/client';
import Pagination from '../components/Pagination';
import './MyPostsPage.css';

function formatDate(dateStr) {
  const d = new Date(dateStr.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function MyPostsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ posts: [], pagination: { totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load(targetPage = page) {
    setLoading(true);
    postsApi
      .mine({ page: targetPage })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  async function handleDelete(post) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await postsApi.remove(post.id);
      load(page);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container my-posts-page">
      <div className="my-posts-header">
        <div>
          <p className="eyebrow">Your desk</p>
          <h1 className="my-posts-title">My posts</h1>
        </div>
        <Link to="/new-post" className="btn btn-primary">Write a new post</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="my-posts-loading"><span className="spinner" /> Loading...</div>
      ) : data.posts.length === 0 ? (
        <div className="my-posts-empty">
          <p>You haven't written anything yet.</p>
          <Link to="/new-post" className="btn btn-primary">Write your first post</Link>
        </div>
      ) : (
        <table className="my-posts-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Stats</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.posts.map((post) => (
              <tr key={post.id}>
                <td className="my-posts-title-cell">
                  <Link to={`/posts/${post.slug}`}>{post.title}</Link>
                </td>
                <td>
                  <span className={`my-posts-status ${post.published ? 'published' : 'draft'}`}>
                    {post.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="my-posts-stats">♥ {post.likeCount} &nbsp; ✎ {post.commentCount}</td>
                <td className="my-posts-date">{formatDate(post.createdAt)}</td>
                <td className="my-posts-actions">
                  <Link to={`/edit-post/${post.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(post)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Pagination
        page={data.pagination.page || page}
        totalPages={data.pagination.totalPages || 1}
        onChange={setPage}
      />
    </div>
  );
}
