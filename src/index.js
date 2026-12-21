// Cloudflare Worker entry (see wrangler.jsonc). Not part of the Vite bundle:
// the React app starts at main.tsx. Static files in ./dist are served by the
// ASSETS binding; this just hands every request to it.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
