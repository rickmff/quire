export function liveQueue(limit: number) {
  type Slot = { start: () => void; granted: boolean; done: boolean };
  const waiting: Slot[] = [];
  let busy = 0;
  const pump = () => {
    while (busy < limit && waiting.length) {
      const slot = waiting.shift()!;
      slot.granted = true;
      busy++;
      slot.start();
    }
  };
  return {
    request(start: () => void) {
      const slot: Slot = { start, granted: false, done: false };
      waiting.push(slot);
      pump();
      return () => {
        if (slot.done) return;
        slot.done = true;
        if (!slot.granted) waiting.splice(waiting.indexOf(slot), 1);
        else {
          busy--;
          pump();
        }
      };
    },
    get busy() {
      return busy;
    },
    get waiting() {
      return waiting.length;
    },
  };
}
