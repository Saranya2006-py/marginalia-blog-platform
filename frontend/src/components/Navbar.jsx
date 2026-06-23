import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container-wide navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-mark">M.</span>
          <span className="navbar-brand-name">Marginalia</span>
        </Link>

        <nav className="navbar-links">
          <Link to="/">Read</Link>
          {user && <Link to="/new-post">Write</Link>}
          {user && <Link to="/my-posts">My Posts</Link>}
        </nav>

        <div className="navbar-actions">
          {user ? (
            <div className="navbar-user">
              <Link to="/profile" className="navbar-user-link">
                <Avatar username={user.username} color={user.avatar_color} size={28} />
                <span className="navbar-username">{user.username}</span>
              </Link>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </div>
          ) : (
            <div className="navbar-guest">
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
