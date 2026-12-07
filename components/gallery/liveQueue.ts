export type LiveTicket = { free: () => void; hurry: () => void };

export function liveQueue(limit: number, defer: (run: () => void) => void = (run) => run()) {
  type Slot = { start: () => void; urgent: boolean; granted: boolean; done: boolean };
  const waiting: Slot[] = [];
  const running = new Set<Slot>();
  let held = false;
  let deferred = false;
  const urgentPending = () => waiting.some((s) => s.urgent) || [...running].some((s) => s.urgent);
  const next = () => {
    if (held || running.size >= limit) return undefined;
    const urgent = waiting.find((s) => s.urgent);
    if (urgent) return urgent;
    if (running.size >= limit - 1 || urgentPending()) return undefined;
    return waiting[0];
  };
  const grant = () => {
    deferred = false;
    const slot = next();
    if (!slot) return;
    waiting.splice(waiting.indexOf(slot), 1);
    slot.granted = true;
    running.add(slot);
    slot.start();
    pump();
  };
  const pump = () => {
    if (deferred || !next()) return;
    deferred = true;
    defer(grant);
  };
  return {
    request(start: () => void, urgent = true): LiveTicket {
      const slot: Slot = { start, urgent, granted: false, done: false };
      waiting.push(slot);
      pump();
      return {
        free: () => {
          if (slot.done) return;
          slot.done = true;
          if (!slot.granted) waiting.splice(waiting.indexOf(slot), 1);
          else running.delete(slot);
          pump();
        },
        hurry: () => {
          if (slot.done || slot.urgent) return;
          slot.urgent = true;
          pump();
        },
      };
    },
    hold(on: boolean) {
      held = on;
      pump();
    },
    get busy() {
      return running.size;
    },
    get waiting() {
      return waiting.length;
    },
  };
}

export function liveCache(limit: () => number, busy: () => boolean = () => false) {
  const parked = new Set<() => void>();
  const trim = (max: number) => {
    for (const oldest of parked) {
      if (parked.size <= max) break;
      parked.delete(oldest);
      oldest();
    }
  };
  return {
    park(evict: () => void) {
      parked.add(evict);
      trim(busy() ? limit() * 2 : limit());
      return () => {
        parked.delete(evict);
      };
    },
    trim: () => trim(limit()),
    get size() {
      return parked.size;
    },
  };
}
