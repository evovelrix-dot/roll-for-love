import { onRequestGet, onRequestPost } from './functions/api/lb.js';

// Cloudflare Worker entry: serves the game from static assets and handles /api/lb (D1 leaderboard).
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/lb') {
      if (request.method === 'GET') return onRequestGet({ request, env, ctx });
      if (request.method === 'POST') return onRequestPost({ request, env, ctx });
      return new Response('method not allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  }
};
