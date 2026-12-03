# TubeLite Server

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (local MongoDB or Atlas URI)
3. `npm run dev`
4. Optional: `node seed-admin.js` to create the first admin

All routes are under `/api`. Send `Authorization: Bearer <accessToken>` on protected routes.
