/**
 * A minimal fake of the Web Audio API surface our voices use, so integration
 * tests can drive the real SoundManager + voice code without a browser.
 */

export class FakeAudioParam {
  value = 0;
  readonly events: string[] = [];

  setValueAtTime(value: number, time: number): void {
    this.events.push(`set:${value}@${time}`);
  }

  linearRampToValueAtTime(value: number, time: number): void {
    this.events.push(`ramp:${value}@${time}`);
  }

  cancelScheduledValues(time: number): void {
    this.events.push(`cancel@${time}`);
  }

  setTargetAtTime(value: number, time: number, constant: number): void {
    this.events.push(`target:${value}@${time}~${constant}`);
  }
}

class FakeNode {
  readonly connections: FakeNode[] = [];

  connect<T extends FakeNode>(target: T): T {
    this.connections.push(target);
    return target;
  }

  disconnect(): void {
    this.connections.length = 0;
  }
}

export class FakeGainNode extends FakeNode {
  gain = new FakeAudioParam();
}

export class FakeOscillatorNode extends FakeNode {
  type = 'sine';
  frequency = new FakeAudioParam();
  onended: (() => void) | null = null;
  started = false;
  stopped = false;

  start(_when?: number): void {
    this.started = true;
  }

  stop(_when?: number): void {
    this.stopped = true;
  }
}

export class FakeBufferSourceNode extends FakeNode {
  buffer: unknown = null;
  loop = false;
  onended: (() => void) | null = null;
  started = false;
  stopped = false;

  start(_when?: number): void {
    this.started = true;
  }

  stop(_when?: number): void {
    this.stopped = true;
  }
}

export class FakeBiquadFilterNode extends FakeNode {
  type = 'lowpass';
  frequency = new FakeAudioParam();
  Q = new FakeAudioParam();
}

export class FakeAudioContext {
  currentTime = 0;
  state = 'running';
  sampleRate = 8000;
  destination = new FakeNode();
  resumed = false;

  readonly oscillators: FakeOscillatorNode[] = [];
  readonly bufferSources: FakeBufferSourceNode[] = [];
  readonly gains: FakeGainNode[] = [];

  async resume(): Promise<void> {
    this.resumed = true;
    this.state = 'running';
  }

  createGain(): FakeGainNode {
    const node = new FakeGainNode();
    this.gains.push(node);
    return node;
  }

  createOscillator(): FakeOscillatorNode {
    const node = new FakeOscillatorNode();
    this.oscillators.push(node);
    return node;
  }

  createBufferSource(): FakeBufferSourceNode {
    const node = new FakeBufferSourceNode();
    this.bufferSources.push(node);
    return node;
  }

  createBiquadFilter(): FakeBiquadFilterNode {
    return new FakeBiquadFilterNode();
  }

  createBuffer(_channels: number, length: number, _sampleRate: number): { getChannelData(channel: number): Float32Array } {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
}

/** Convenience factory typed for SoundManager's injectable constructor. */
export function fakeContextFactory(): { factory: () => AudioContext; created: FakeAudioContext[] } {
  const created: FakeAudioContext[] = [];
  return {
    created,
    factory: () => {
      const context = new FakeAudioContext();
      created.push(context);
      return context as unknown as AudioContext;
    },
  };
}
