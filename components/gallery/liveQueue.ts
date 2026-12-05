export type LiveTicket = { free: () => void; hurry: () => void };

export function liveQueue(limit: number) {
  type Slot = { start: () => void; urgent: boolean; granted: boolean; done: boolean };
  const waiting: Slot[] = [];
  const running = new Set<Slot>();
  const urgentPending = () => waiting.some((s) => s.urgent) || [...running].some((s) => s.urgent);
  const next = () => {
    if (running.size >= limit) return undefined;
    const urgent = waiting.find((s) => s.urgent);
    if (urgent) return urgent;
    if (running.size >= limit - 1 || urgentPending()) return undefined;
    return waiting[0];
  };
  const pump = () => {
    for (let slot = next(); slot; slot = next()) {
      waiting.splice(waiting.indexOf(slot), 1);
      slot.granted = true;
      running.add(slot);
      slot.start();
    }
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
    get busy() {
      return running.size;
    },
    get waiting() {
      return waiting.length;
    },
  };
}
