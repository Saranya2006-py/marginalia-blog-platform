import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './PostEditorPage.css';

export default function PostEditorPage() {
  const { id } = useParams();
  const isEditing = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [published, setPublished] = useState(true);
  const [loading, setLoading] = useState(isEditing);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;

    // Find the post via /mine since we only have numeric id and getBySlug needs slug.
    postsApi
      .mine({ limit: 100 })
      .then((data) => {
        if (cancelled) return;
        const found = data.posts.find((p) => String(p.id) === String(id));
        if (!found) {
          setError('Post not found, or you do not have permission to edit it.');
          return;
        }
        setTitle(found.title);
        setExcerpt(found.excerpt || '');
        setContent(found.content);
        setTags(found.tags.join(', '));
        setPublished(found.published);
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
  }, [id, isEditing]);

  async function handleSubmit(e, publishOverride) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      title: title.trim(),
      content: content.trim(),
      excerpt: excerpt.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .join(','),
      published: publishOverride !== undefined ? publishOverride : published
    };

    try {
      if (isEditing) {
        const result = await postsApi.update(id, payload);
        navigate(`/posts/${result.post.slug}`);
      } else {
        const result = await postsApi.create(payload);
        navigate(`/posts/${result.post.slug}`);
      }
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <span className="spinner" />
      </div>
    );
  }

  return (
    <div className="container post-editor">
      <p className="eyebrow">{isEditing ? 'Editing' : 'New entry'}</p>
      <h1 className="post-editor-title">{isEditing ? 'Edit post' : 'Write a new post'}</h1>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={(e) => handleSubmit(e, true)}>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your post a title"
            minLength={3}
            maxLength={200}
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="excerpt">Excerpt (optional)</label>
          <input
            id="excerpt"
            type="text"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="A short summary shown on the homepage"
            maxLength={300}
          />
        </div>

        <div className="field">
          <label htmlFor="tags">Tags (comma-separated, optional)</label>
          <input
            id="tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="webdev, tutorial, life"
          />
        </div>

        <div className="field">
          <label htmlFor="content">Content</label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your post here. Separate paragraphs with a blank line."
            rows={16}
            minLength={10}
            required
          />
        </div>

        <div className="post-editor-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={submitting}
            onClick={(e) => handleSubmit(e, false)}
          >
            Save as draft
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Publishing...' : isEditing ? 'Save & publish' : 'Publish post'}
          </button>
        </div>
      </form>
    </div>
  );
}
