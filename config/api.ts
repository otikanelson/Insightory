const LIVE_API = 'https://insightory-backend.vercel.app/api';

export const API_BASE: string = (process.env.EXPO_PUBLIC_API_URL || LIVE_API).replace(/\/+$/, '');

// Kept for files that already import API_URL from here.
export const API_URL = API_BASE;

// Vercel runs the backend as serverless functions, which can't keep a WebSocket open.
export const WEBSOCKET_AVAILABLE = !/\.vercel\.app/i.test(API_BASE);

// WebSocket address, worked out from the API address.
export const WS_URL = API_BASE.replace(/\/api$/, '').replace(/^http/, 'ws');