import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import routes from './routes/index.js';

const app = express();

// Allow the React dev server on any local port, plus CLIENT_URL when the client is hosted elsewhere
// app.use(cors({
//   origin: (origin, cb) => {
//     const ok = !origin || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) || origin === process.env.CLIENT_URL;
//     cb(null, ok);
//   },
// }));

app.use(cors())
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ app: 'TubeLite API', status: 'ok' }));
app.use('/api', routes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// If the React app has been built (client/dist), serve it from this server too
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (req, res) => res.json({ app: 'TubeLite API', status: 'ok' }));
}

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`)))
  .catch((e) => { console.error('DB connection failed:', e.message); process.exit(1); });