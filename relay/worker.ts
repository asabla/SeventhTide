interface Bindings {
  GAME_ORIGIN: string;
  TURN_KEY_ID: string;
  TURN_KEY_API_TOKEN: string;
  LIMIT: { limit: (request: { key: string }) => Promise<{ success: boolean }> };
}

export default {
  async fetch(request: Request, env: Bindings) {
    const origin = request.headers.get("origin");
    if (
      !env.GAME_ORIGIN ||
      origin !== env.GAME_ORIGIN ||
      request.method !== "POST" ||
      new URL(request.url).pathname !== "/credentials"
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip || !(await env.LIMIT.limit({ key: ip })).success)
      return new Response(null, { status: 429, headers });
    const response = await fetch(
      "https://rtc.live.cloudflare.com/v1/turn/keys/" +
        encodeURIComponent(env.TURN_KEY_ID) +
        "/credentials/generate-ice-servers",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.TURN_KEY_API_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: 3600 }),
      },
    );
    if (!response.ok) return new Response(null, { status: 502, headers });
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("iceServers" in data))
      return new Response(null, { status: 502, headers });
    return Response.json({ iceServers: data.iceServers }, { headers });
  },
};
