
import manifest from "./manifest.js";
import handlers from "./handlers.js";
import api from "./api.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return json({});
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/manifest.json") {
        return json(manifest);
      }

      if (path === "/health") {
        return json(await api.healthCheck());
      }

      if (path === "/") {
        return json({
          name: "StreamSports99",
          manifest: url.origin + "/manifest.json"
        });
      }

      const match = path.match(
        /^\/(catalog|meta|stream)\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/
      );

      if (!match) {
        return json({ error: "Not found" }, 404);
      }

      const [, resource, type, rawId, rawExtra] = match;
      const id = decodeURIComponent(rawId);
      const extra = Object.fromEntries(url.searchParams);

      if (rawExtra) {
        for (const [key, value] of new URLSearchParams(rawExtra)) {
          extra[key] = value;
        }
      }

      const args = { type, id, extra };

      if (resource === "catalog") {
        return json(await handlers.catalogHandler(args));
      }

      if (resource === "meta") {
        return json(await handlers.metaHandler(args));
      }

      if (resource === "stream") {
        return json(await handlers.streamHandler(args));
      }

      return json({ error: "Not found" }, 404);

    } catch (error) {
      return json({ error: error.message }, 500);
    }
  }
};
