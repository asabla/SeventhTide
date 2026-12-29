import { fourSailorVersion, rulesVersion } from "@seventh-tide/rules";

export const protocol =
  "seventh-tide/2/" + rulesVersion + "/" + fourSailorVersion;
const limit = 60 * 1024;
export type Description = { type: "offer" | "answer"; sdp: string };
export type Link = { send: (message: unknown) => void; close: () => void };
export type Receiver = (link: Link, message: unknown) => void;

// Gather once so that a complete offer or answer can travel by clipboard.
export function readDescription(text: string): Description {
  if (text.length > limit) throw new Error("Invitation too large.");
  const data: unknown = JSON.parse(text);
  if (
    typeof data !== "object" ||
    !data ||
    !("version" in data) ||
    data.version !== protocol ||
    !("type" in data) ||
    (data.type !== "offer" && data.type !== "answer") ||
    !("sdp" in data) ||
    typeof data.sdp !== "string"
  )
    throw new Error(
      "Incompatible voyage. Reload the game and request a new invite.",
    );
  return { type: data.type, sdp: data.sdp };
}

export class Crossing {
  private pc: RTCPeerConnection;
  private channel?: RTCDataChannel;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ended = false;
  private receive: Receiver;
  private connected: (link: Link) => void;
  private disconnected: () => void;

  constructor(
    servers: RTCIceServer[],
    connected: (link: Link) => void,
    receive: Receiver,
    disconnected: () => void,
  ) {
    this.pc = new RTCPeerConnection({ iceServers: servers });
    this.receive = receive;
    this.connected = connected;
    this.disconnected = disconnected;
    this.pc.ondatachannel = (e) => this.bind(e.channel);
    this.pc.onconnectionstatechange = () => {
      if (["failed", "closed"].includes(this.pc.connectionState)) this.close();
    };
    this.timer = setTimeout(() => this.close(), 120000);
  }
  close() {
    if (this.ended) return;
    this.ended = true;
    clearTimeout(this.timer);
    this.channel?.close();
    this.pc.close();
    this.disconnected();
  }
  private bind(channel: RTCDataChannel) {
    if (this.channel || channel.label !== protocol || !channel.ordered) {
      channel.close();
      return;
    }
    this.channel = channel;
    const link: Link = {
      send: (message) => {
        const data = JSON.stringify(message);
        if (
          channel.readyState !== "open" ||
          channel.bufferedAmount > limit * 8 ||
          new TextEncoder().encode(data).length > limit
        ) {
          this.close();
          return;
        }
        try {
          channel.send(data);
        } catch {
          this.close();
        }
      },
      close: () => this.close(),
    };
    channel.addEventListener("open", () => {
      clearTimeout(this.timer);
      this.connected(link);
    });
    channel.addEventListener("close", () => this.close());
    channel.addEventListener("error", () => this.close());
    channel.addEventListener("message", ({ data }) => {
      if (typeof data !== "string" || data.length > limit) return this.close();
      try {
        const value: unknown = JSON.parse(data);
        this.receive(link, value);
      } catch {
        this.close();
      }
    });
  }
  private async gather(desc: RTCSessionDescriptionInit) {
    const pc = this.pc;
    await pc.setLocalDescription(desc);
    if (pc.iceGatheringState !== "complete")
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("Connection discovery timed out.")),
          15000,
        );
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") {
            clearTimeout(timer);
            resolve();
          }
        };
      });
    const local = pc.localDescription;
    if (!local?.sdp.includes("a=candidate:"))
      throw new Error(
        "No network route. Check the connection or configure a relay.",
      );
    return JSON.stringify({
      version: protocol,
      type: local.type,
      sdp: local.sdp,
    });
  }
  async offer() {
    this.bind(this.pc.createDataChannel(protocol, { ordered: true }));
    return this.gather(await this.pc.createOffer());
  }
  async answer(invite: string) {
    const offer = readDescription(invite);
    if (offer.type !== "offer") throw new Error("Expected an invitation.");
    await this.pc.setRemoteDescription(offer);
    return this.gather(await this.pc.createAnswer());
  }
  async accept(reply: string) {
    const answer = readDescription(reply);
    if (answer.type !== "answer")
      throw new Error("Expected the reply from your friend.");
    await this.pc.setRemoteDescription(answer);
  }
}
