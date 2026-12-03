import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = () => api('/admin/users').then(setUsers).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn) => { setError(''); try { await fn(); load(); } catch (e) { setError(e.message); } };

  return (
    <>
      <h1>Admin</h1>
      {error && <p className="error">{error}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td><td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u._id === user.id} onChange={(e) => run(() => api(`/admin/users/${u._id}/role`, { method: 'PATCH', body: { role: e.target.value } }))}>
                    <option>viewer</option><option>creator</option><option>admin</option>
                  </select>
                </td>
                <td>{u._id !== user.id && <button className="link" onClick={() => window.confirm(`Delete ${u.name}?`) && run(() => api(`/admin/users/${u._id}`, { method: 'DELETE' }))}>Delete</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}