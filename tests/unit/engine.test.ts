import { describe, expect, it, vi } from 'vitest';
import { SoundManager, type Voice, type VoiceHandle } from '../../src/modules/audio/engine';
import { fakeContextFactory } from '../helpers/fakeAudio';

/** A controllable voice that records lifecycle calls. */
function makeVoice(): { voice: Voice; stops: () => number; end: () => void } {
  let stopCount = 0;
  let ended: (() => void) | null = null;
  const voice: Voice = {
    start(_context, _output, onEnded): VoiceHandle {
      ended = onEnded;
      return {
        stop() {
          stopCount += 1;
        },
      };
    },
  };
  return {
    voice,
    stops: () => stopCount,
    end: () => ended?.(),
  };
}

describe('SoundManager', () => {
  it('starts a voice on toggle and reports it active', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const { voice } = makeVoice();

    await manager.toggle('shush', voice);
    expect(manager.activeId).toBe('shush');
  });

  it('toggling the active id stops it', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const { voice, stops } = makeVoice();

    await manager.toggle('shush', voice);
    await manager.toggle('shush', voice);

    expect(manager.activeId).toBeNull();
    expect(stops()).toBe(1);
  });

  it('switching sounds stops the previous voice first', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const first = makeVoice();
    const second = makeVoice();

    await manager.toggle('shush', first.voice);
    await manager.toggle('heartbeat', second.voice);

    expect(first.stops()).toBe(1);
    expect(second.stops()).toBe(0);
    expect(manager.activeId).toBe('heartbeat');
  });

  it('clears the active sound when a voice ends naturally', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const { voice, end } = makeVoice();

    await manager.toggle('lullaby', voice);
    end();

    expect(manager.activeId).toBeNull();
  });

  it('ignores a stale onEnded after the voice was replaced', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const first = makeVoice();
    const second = makeVoice();

    await manager.toggle('shush', first.voice);
    await manager.toggle('heartbeat', second.voice);
    first.end(); // late natural end from the already-stopped voice

    expect(manager.activeId).toBe('heartbeat');
  });

  it('notifies listeners on every change and supports unsubscribe', async () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const { voice } = makeVoice();
    const seen: Array<string | null> = [];
    const unsubscribe = manager.onChange((id) => seen.push(id));

    await manager.toggle('shush', voice);
    manager.stop();
    unsubscribe();
    await manager.toggle('shush', voice);

    expect(seen).toEqual(['shush', null]);
  });

  it('resumes a suspended context before starting a voice', async () => {
    const { factory, created } = fakeContextFactory();
    const manager = new SoundManager(factory);
    const { voice } = makeVoice();

    await manager.toggle('shush', voice);
    created[0]!.state = 'suspended';
    await manager.toggle('shush', voice); // stop
    await manager.toggle('shush', voice); // restart on suspended context

    expect(created[0]!.resumed).toBe(true);
  });

  it('stop() is safe when nothing is playing', () => {
    const manager = new SoundManager(fakeContextFactory().factory);
    const listener = vi.fn();
    manager.onChange(listener);

    manager.stop();

    expect(listener).not.toHaveBeenCalled();
    expect(manager.activeId).toBeNull();
  });
});
