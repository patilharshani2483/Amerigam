// Vercel serverless entry: the whole Express API runs as one function. vercel.json rewrites every
// /api/* request here, and Express still sees the original path (/api/posts, /api/auth/me, …).
// Socket.IO is not available on Vercel; the frontend polls instead (VITE_REALTIME=poll).
import { createApp } from '../backend/src/app';

export default createApp();
