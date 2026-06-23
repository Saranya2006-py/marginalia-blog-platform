import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import './ProfilePage.css';

const COLOR_OPTIONS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6', '#14b8a6'];

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatar_color || COLOR_OPTIONS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({ bio, avatarColor });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div className="container profile-page">
      <p className="eyebrow">Your byline</p>
      <h1 className="profile-title">Profile</h1>

      <div className="profile-preview">
        <Avatar username={user.username} color={avatarColor} size={56} />
        <div>
          <div className="profile-username">{user.username}</div>
          <div className="profile-email">{user.email}</div>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {saved && <div className="profile-saved-banner">Profile updated.</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="bio">Bio</label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell readers a little about yourself..."
            rows={4}
            maxLength={280}
          />
        </div>

        <div className="field">
          <label>Avatar color</label>
          <div className="profile-color-grid">
            {COLOR_OPTIONS.map((color) => (
              <button
                key={color}
                type="button"
                className={`profile-color-swatch ${avatarColor === color ? 'selected' : ''}`}
                style={{ background: color }}
                onClick={() => setAvatarColor(color)}
                aria-label={`Choose color ${color}`}
              />
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
