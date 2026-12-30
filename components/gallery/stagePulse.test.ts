import { describe, expect, it, vi } from "vitest";
import { DEAD_AFTER, PING_EVERY, RESTART_GAP, stagePulse, type PulseHost } from "@/components/gallery/stagePulse";

function fakeHost() {
  const state = { now: 0, visible: true, answer: true, opened: 0, closed: 0 };
  let beat = () => {};
  let shown = () => {};
  let pong: (id: number) => void = () => {};
  const host: PulseHost = {
    now: () => state.now,
    visible: () => state.visible,
    every: (_ms, run) => {
      beat = run;
      return () => {};
    },
    onVisible: (run) => {
      shown = run;
      return () => {};
    },
    open: (onPong) => {
      state.opened++;
      pong = onPong;
      return {
        ping: (id) => {
          if (state.answer) pong(id);
        },
        close: () => {
          state.closed++;
        },
      };
    },
  };
  const wait = (ms: number) => {
    for (let t = 0; t < ms; t += PING_EVERY) {
      state.now += PING_EVERY;
      beat();
    }
  };
  return { host, state, wait, show: () => shown() };
}

describe("stagePulse", () => {
  it("leaves a stage that answers alone", () => {
    const { host, wait } = fakeHost();
    const dead = vi.fn();
    stagePulse(host, dead);
    wait(DEAD_AFTER * 5);
    expect(dead).not.toHaveBeenCalled();
  });

  it("reopens the stage once it stops answering", () => {
    const { host, state, wait } = fakeHost();
    const dead = vi.fn();
    stagePulse(host, dead);
    wait(PING_EVERY * 2);
    state.answer = false;
    wait(DEAD_AFTER + PING_EVERY * 2);
    expect(dead).toHaveBeenCalledOnce();
    expect(state.opened).toBe(2);
    expect(state.closed).toBe(1);
  });

  it("waits for a first answer before it calls the stage dead", () => {
    const { host, state, wait } = fakeHost();
    state.answer = false;
    const dead = vi.fn();
    stagePulse(host, dead);
    wait(DEAD_AFTER * 3);
    expect(dead).not.toHaveBeenCalled();
  });

  it("restarts at most once in the restart gap", () => {
    const { host, state, wait } = fakeHost();
    const dead = vi.fn();
    stagePulse(host, dead);
    wait(PING_EVERY);
    state.answer = false;
    wait(DEAD_AFTER + PING_EVERY * 2);
    state.answer = true;
    wait(PING_EVERY);
    state.answer = false;
    wait(DEAD_AFTER + PING_EVERY * 2);
    expect(dead).toHaveBeenCalledOnce();
    wait(RESTART_GAP);
    expect(dead).toHaveBeenCalledTimes(2);
  });

  it("does not count time while the page is hidden", () => {
    const { host, state, wait, show } = fakeHost();
    const dead = vi.fn();
    stagePulse(host, dead);
    wait(PING_EVERY);
    state.visible = false;
    state.answer = false;
    wait(DEAD_AFTER * 3);
    state.visible = true;
    state.answer = true;
    show();
    wait(PING_EVERY);
    expect(dead).not.toHaveBeenCalled();
  });
});
