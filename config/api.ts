// The one place the app gets its server address from.
// Set EXPO_PUBLIC_API_URL in .env to use a local backend, e.g. http://192.168.100.6:8000/api
// (restart Expo with --clear after changing it). Without it, the live server is used.
const LIVE_API = 'https://insightory-backend.vercel.app/api';

// Normalize to remove trailing slashes
const rawUrl = process.env.EXPO_PUBLIC_API_URL || LIVE_API;
const normalizedUrl = rawUrl.replace(/\/+$/, '');

// Extract base URL (without /api path) for WebSocket
export const API_BASE: string = normalizedUrl.endsWith('/api') 
  ? normalizedUrl.slice(0, -4)  // Remove '/api'
  : normalizedUrl;

// API_URL includes /api path and is what files use in axios calls
export const API_URL: string = normalizedUrl.endsWith('/api') 
  ? normalizedUrl 
  : `${normalizedUrl}/api`;

// Vercel runs the backend as serverless functions, which can't keep a WebSocket open.
export const WEBSOCKET_AVAILABLE = !/\.vercel\.app/i.test(API_BASE);

// WebSocket address, worked out from the base API address.
export const WS_URL = API_BASE.replace(/^http/, 'ws');