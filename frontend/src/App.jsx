import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Watch from './pages/Watch.jsx';
import Channel from './pages/Channel.jsx';
import Library from './pages/Library.jsx';
import Studio from './pages/Studio.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // Like YouTube: sidebar open on wide screens, closed on the Watch page and on phones
  useEffect(() => {
    setOpen(window.innerWidth > 1000 && !pathname.startsWith('/watch'));
  }, [pathname]);

  return (
    <div className={`shell ${open ? 'open' : ''}`}>
      <Navbar onMenu={() => setOpen((o) => !o)} />
      <Sidebar open={open} />
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main className="main">
        <div className="page">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/watch/:id" element={<Watch />} />
            <Route path="/channel/:id" element={<Channel />} />
            <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />
            <Route path="/studio" element={<ProtectedRoute roles={['creator', 'admin']}><Studio /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Admin /></ProtectedRoute>} />
            <Route path="*" element={<p className="note">Page not found.</p>} />
          </Routes>
        </div>
      </main>
    </div>
  );
}