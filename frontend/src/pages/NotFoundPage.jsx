import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '100px 24px', textAlign: 'center' }}>
      <p className="eyebrow">404</p>
      <h1 style={{ fontSize: 36, margin: '10px 0 18px' }}>This page is off the page.</h1>
      <p style={{ color: 'var(--ink-soft)', marginBottom: 24, fontFamily: 'var(--font-ui)' }}>
        Nothing's written here yet.
      </p>
      <Link to="/" className="btn btn-primary">Back to the homepage</Link>
    </div>
  );
}
