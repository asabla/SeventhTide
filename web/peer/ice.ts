function relay(value: unknown): value is RTCIceServer {
  if (
    !value ||
    typeof value !== "object" ||
    !("urls" in value) ||
    !("credential" in value) ||
    !("username" in value) ||
    typeof value.username !== "string" ||
    !value.username ||
    typeof value.credential !== "string" ||
    !value.credential
  )
    return false;
  const urls = Array.isArray(value.urls) ? value.urls : [value.urls];
  return (
    urls.length > 0 &&
    urls.every(
      (url: unknown) =>
        typeof url === "string" &&
        /^turns?:[a-z0-9.-]+(:\d+)?(\?transport=(tcp|udp))?$/i.test(url),
    )
  );
}

export async function iceServers(
  endpoint: unknown,
  request = fetch,
): Promise<RTCIceServer[]> {
  const direct = [{ urls: "stun:stun.cloudflare.com:3478" }];
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://"))
    return direct;
  try {
    const response = await request(endpoint, {
      method: "POST",
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return direct;
    const data: unknown = await response.json();
    if (data && typeof data === "object" && "iceServers" in data) {
      const offered = Array.isArray(data.iceServers)
        ? data.iceServers
        : [data.iceServers];
      return [...direct, ...offered.filter(relay).slice(0, 4)];
    }
  } catch {
    // Direct peers can still connect during a relay outage.
  }
  return direct;
}
