import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postsApi } from '../api/client';
import PostCard from '../components/PostCard';
import Pagination from '../components/Pagination';
import './HomePage.css';

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page')) || 1;
  const tag = searchParams.get('tag') || '';
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const search = searchParams.get('search') || '';

  const [data, setData] = useState({ posts: [], pagination: { totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    postsApi
      .list({ page, search, tag })
      .then((res) => {
        if (!cancelled) setData(res);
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
  }, [page, search, tag]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (searchInput.trim()) next.set('search', searchInput.trim());
    next.set('page', '1');
    setSearchParams(next);
  }

  function clearTag() {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    next.set('page', '1');
    setSearchParams(next);
  }

  function handlePageChange(newPage) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(newPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="container homepage">
      <div className="homepage-header">
        <p className="eyebrow">Volume I &middot; Issue {page}</p>
        <h1 className="homepage-title">Notes from the writers' margin</h1>
        <p className="homepage-subtitle">
          Essays, dispatches, and field notes — with room for everyone's annotations.
        </p>
      </div>

      <form onSubmit={handleSearchSubmit} className="homepage-search">
        <input
          type="text"
          placeholder="Search posts by title, content, or tag..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn btn-ghost btn-sm">Search</button>
      </form>

      {tag && (
        <div className="homepage-filter-banner">
          Filtering by tag <strong>{tag}</strong>
          <button className="homepage-filter-clear" onClick={clearTag}>Clear ×</button>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="homepage-loading"><span className="spinner" /> Loading posts...</div>
      ) : data.posts.length === 0 ? (
        <div className="homepage-empty">
          <p>No posts found{search ? ` for "${search}"` : ''}{tag ? ` tagged "${tag}"` : ''}.</p>
        </div>
      ) : (
        <div className="homepage-list">
          {data.posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      <Pagination
        page={data.pagination.page || page}
        totalPages={data.pagination.totalPages || 1}
        onChange={handlePageChange}
      />
    </div>
  );
}
