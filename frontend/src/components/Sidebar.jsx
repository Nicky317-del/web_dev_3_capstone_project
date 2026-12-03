import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icon.jsx';
import { Avatar } from './VideoCard.jsx';

export default function Sidebar({ open }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const here = pathname + search;
  const isActive = (to) => (to === '/' ? pathname === '/' : to.includes('?') ? here === to : pathname.startsWith(to));

  const [subs, setSubs] = useState([]);
  const [tick, setTick] = useState(0);

  // the Watch page fires this event after subscribe / unsubscribe
  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener('tubelite-subs', refresh);
    return () => window.removeEventListener('tubelite-subs', refresh);
  }, []);

  useEffect(() => {
    if (!user) { setSubs([]); return; }
    Promise.all([
      api('/channels/subscriptions').then((r) => r.map((c) => ({ to: `/channel/${c._id}`, name: c.name }))).catch(() => []),
      api('/youtube/subscriptions').then((r) => r.map((s) => ({ to: `/?search=${encodeURIComponent(s.name)}`, name: s.name }))).catch(() => []),
    ]).then(([a, b]) => setSubs([...a, ...b]));
  }, [user, tick]);

  const you = user
    ? [['/library?tab=history', 'history', 'History'], ['/library?tab=later', 'later', 'Watch later'], ['/library?tab=lists', 'list', 'Playlists']]
    : [];
  const make = [];
  if (user && ['creator', 'admin'].includes(user.role)) make.push(['/studio', 'create', 'Studio']);
  if (user?.role === 'admin') make.push(['/admin', 'admin', 'Admin']);

  const item = ([to, icon, label]) => (
    <Link key={to} to={to} className={isActive(to) ? 'active' : ''}>
      <Icon name={icon} />{label}
    </Link>
  );

  return (
    <nav className={`side ${open ? 'open' : ''}`} aria-label="Main">
      {item(['/', 'home', 'Home'])}
      {you.length > 0 && <><hr /><h4>You</h4>{you.map(item)}</>}
      {user && (
        <>
          <hr />
          <h4>Subscriptions</h4>
          {subs.length === 0 && <p className="muted side-note">Subscribe to a creator and they will show up here.</p>}
          {subs.map((s) => (
            <Link key={s.to} to={s.to} className="subitem">
              <Avatar name={s.name} small /><span>{s.name}</span>
            </Link>
          ))}
        </>
      )}
      {make.length > 0 && <><hr /><h4>Create</h4>{make.map(item)}</>}
      {!user && (
        <>
          <hr />
          <p className="muted side-note">Sign in to like videos, subscribe and make playlists.</p>
          <Link to="/login" className="signin"><Icon name="user" />Sign in</Link>
        </>
      )}
    </nav>
  );
}