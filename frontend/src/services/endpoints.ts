/// <reference types="vite/client" />

// Local development uses Vite's /api and /ws proxies. A separate static
// deployment needs the public origin of the Node service for both.
const configured = import.meta.env.VITE_API_ORIGIN?.trim();
const server = new URL(configured || window.location.origin);
if (window.location.protocol === 'https:' && server.protocol !== 'https:') {
  throw new Error('VITE_API_ORIGIN must use HTTPS on a secure site.');
}
export const API_BASE = server.origin + '/api';
export const WS_URL = (server.protocol === 'https:' ? 'wss://' : 'ws://') + server.host + '/ws';
