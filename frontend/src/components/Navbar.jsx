import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icon.jsx';
import { initial, avatarColor } from '../format.js';

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('search') || '');
  const navigate = useNavigate();

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/?search=${encodeURIComponent(q.trim())}` : '/');
  };

  return (
    <header className="hdr">
      <div className="left">
        <button className="iconbtn" onClick={onMenu} aria-label="Menu"><Icon name="menu" /></button>
        <Link to="/" className="logo">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <defs>
              <radialGradient id="lamp" cx="50%" cy="40%" r="60%">
                <stop offset="0" stopColor="#ffe08a" />
                <stop offset="1" stopColor="#ffb000" />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="14" fill="url(#lamp)" />
            <path d="M13 10.5l9 5.5-9 5.5z" fill="#1a1200" />
          </svg>
          TubeLite
        </Link>
      </div>

      <form className="search" onSubmit={search} role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" />
        <button aria-label="Search"><Icon name="search" /></button>
      </form>

      <div className="right">
        {user && ['creator', 'admin'].includes(user.role) && (
          <Link to="/studio" className="act"><Icon name="create" size={20} />Create</Link>
        )}
        {user ? (
          <details className="menu">
            <summary className="avatar" style={{ background: avatarColor(user.name) }} aria-label="Account">{initial(user.name)}</summary>
            <div className="pop">
              <strong>{user.name}</strong>
              <span className="muted">{user.email}</span>
              <button className="act" onClick={logout}>Log out</button>
            </div>
          </details>
        ) : (
          <Link to="/login" className="signin"><Icon name="user" size={20} />Sign in</Link>
        )}
      </div>
    </header>
  );
}