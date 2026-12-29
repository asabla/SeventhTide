import { Crossing, type Link, type Receiver } from "./channel.ts";

const bytes = new TextEncoder();
function encode(data: Uint8Array) {
  return btoa(String.fromCharCode(...data))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
function decode(s: string) {
  return Uint8Array.from(
    atob(s.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
}
export function secret() {
  return encode(crypto.getRandomValues(new Uint8Array(32)));
}

// Never publish a seat capability, a room id or cleartext ICE candidates.
export async function envelope(id: string, token: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    decode(token),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const topic =
    "seventh-tide/" +
    encode(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", bytes.encode(id + "/" + token)),
      ),
    );
  const additionalData = bytes.encode(topic);
  return {
    topic,
    async seal(this: void, text: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData },
        key,
        bytes.encode(text),
      );
      return encode(iv) + "." + encode(new Uint8Array(data));
    },
    async open(this: void, value: string) {
      if (value.length > 88000) throw new Error("Oversized signal.");
      const [nonce = "", body = ""] = value.split(".");
      const text = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decode(nonce), additionalData },
        key,
        decode(body),
      );
      return new TextDecoder().decode(text);
    },
  };
}
export interface Bus {
  publish: (topic: string, data: string) => void;
  listen: (topic: string, receive: (data: string) => void) => () => void;
  close: () => void;
}

export async function discovery(url: string): Promise<Bus> {
  const { connect } = await import("mqtt");
  const client = connect(url, {
    reconnectPeriod: 5000,
    connectTimeout: 10000,
    queueQoSZero: false,
  });
  const listeners = new Map<string, (data: string) => void>();
  client.on("connect", () => {
    for (const topic of listeners.keys()) client.subscribe(topic);
  });
  client.on("message", (topic, message) => {
    if (message.length <= 88000) listeners.get(topic)?.(message.toString());
  });
  return {
    publish(topic, data) {
      if (client.connected) client.publish(topic, data);
    },
    listen(topic, receive) {
      listeners.set(topic, receive);
      if (client.connected) client.subscribe(topic);
      return () => {
        listeners.delete(topic);
        if (client.connected) client.unsubscribe(topic);
      };
    },
    close() {
      listeners.clear();
      client.end(true);
    },
  };
}

export interface PeerEvents {
  connected: (link: Link) => void;
  receive: Receiver;
  lost: () => void;
  error: (message: string) => void;
}

// Guests repeat their offer until the host is online. Replies apply only to
// this negotiation. Old attempts cannot replace a live data channel.
export async function introduce(
  bus: Bus,
  id: string,
  token: string,
  host: boolean,
  servers: RTCIceServer[] | (() => Promise<RTCIceServer[]>),
  events: PeerEvents,
) {
  const { topic, seal, open } = await envelope(id, token);
  const outbound = topic + (host ? "/answer" : "/offer");
  const inbound = topic + (host ? "/offer" : "/answer");
  let stopped = false,
    live = false,
    busy = false;
  let crossing: Crossing | undefined;
  let retry: ReturnType<typeof setInterval> | undefined;
  let answered = false;
  let pending = "",
    nonce = secret();
  const fail = (e: unknown) => {
    if (!stopped)
      events.error(e instanceof Error ? e.message : "Cannot reach this crew.");
  };
  async function make() {
    const ice = typeof servers === "function" ? await servers() : servers;
    if (stopped) throw new Error("Closed connection.");
    const pc: Crossing = new Crossing(
      ice,
      (link) => {
        if (stopped || pc !== crossing) return link.close();
        live = true;
        pending = "";
        clearInterval(retry);
        events.connected(link);
      },
      events.receive,
      () => {
        if (stopped || pc !== crossing) return;
        live = false;
        crossing = undefined;
        pending = "";
        clearInterval(retry);
        events.lost();
      },
    );
    crossing = pc;
    return pc;
  }
  const send = () => {
    if (!stopped && !live && pending) bus.publish(outbound, pending);
  };
  async function receive(data: string) {
    if (stopped || live || busy) return;
    const plain = await open(data).catch(() => null);
    if (!plain || stopped || live || busy) return;
    const request = plain.slice(0, 43);
    if (!/^[\w-]{43}$/.test(request)) return;
    const desc = plain.slice(43);
    busy = true;
    try {
      if (host) {
        if (crossing && nonce === request) return send();
        if (crossing) return;
        nonce = request;
        pending = await seal(nonce + (await (await make()).answer(desc)));
        send();
      } else if (!answered && crossing && nonce === request) {
        answered = true;
        await crossing.accept(desc);
        clearInterval(retry);
      }
    } catch (e) {
      fail(e);
      crossing?.close();
    } finally {
      busy = false;
    }
  }
  const remove = bus.listen(inbound, (data) => {
    void receive(data).catch(fail);
  });
  if (!host) {
    try {
      pending = await seal(nonce + (await (await make()).offer()));
      retry = setInterval(send, 3000);
      send();
    } catch (e) {
      fail(e);
      crossing?.close();
    }
  }
  return () => {
    stopped = true;
    clearInterval(retry);
    remove();
    crossing?.close();
  };
}
