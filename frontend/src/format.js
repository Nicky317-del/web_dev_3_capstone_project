const nf = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const viewsText = (n = 0) => `${nf.format(n)} views`;

export function ago(date) {
  if (!date) return '';
  const s = Math.max(1, (Date.now() - new Date(date)) / 1000);
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [name, sec] of units) {
    if (s >= sec) { const n = Math.floor(s / sec); return `${n} ${name}${n > 1 ? 's' : ''} ago`; }
  }
  return 'Just now';
}

// ISO 8601 duration (PT1H2M3S) -> 1:02:03
export function clock(iso = '') {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const [h, min, sec] = [m[1] || 0, m[2] || 0, m[3] || 0].map(Number);
  const pad = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${pad(min)}:${pad(sec)}` : `${min}:${pad(sec)}`;
}

export const initial = (name = '') => (name.trim()[0] || '?').toUpperCase();

export function avatarColor(name = '') {
  let x = 0;
  for (const c of name) x = (x * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${x} 45% 40%)`;
}