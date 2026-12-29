import type { Bus } from "./signals.ts";

export function manualMode() {
  return new URLSearchParams(location.search).has("manual");
}

export class ManualExchange implements Bus {
  private listeners = new Map<string, (data: string) => void>();
  private pending = "";
  publish(topic: string, data: string) {
    this.pending = topic + " " + data;
  }
  listen(topic: string, fn: (data: string) => void) {
    this.listeners.set(topic, fn);
    return () => {
      this.listeners.delete(topic);
    };
  }
  close() {
    this.listeners.clear();
    this.pending = "";
  }
  take(message: string) {
    const [topic = "", data = ""] = message.trim().split(" ");
    const receive = this.listeners.get(topic);
    if (!receive || !data || data.length > 88000)
      throw new Error("Copy the code from this voyage.");
    this.pending = "";
    receive(data);
  }
  code() {
    if (!this.pending)
      throw new Error("No code yet. Wait for a network route.");
    return this.pending;
  }
}
export const exchange = new ManualExchange();
