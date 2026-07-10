/**
 * Shared Web Audio engine for the page's comfort sounds.
 *
 * One SoundManager owns a lazily created AudioContext and enforces a single
 * active sound at a time: starting the heartbeat gently stops the shush, so
 * the page never plays a cacophony. UI code subscribes via onChange and
 * re-renders every toggle button from the single source of truth.
 */

export interface VoiceHandle {
  /** Stop playback promptly (a short fade is fine); must be idempotent. */
  stop(): void;
}

export interface Voice {
  /**
   * Build and start this voice's audio graph.
   * @param onEnded called when the voice finishes on its own (not via stop()).
   */
  start(context: AudioContext, output: AudioNode, onEnded: () => void): VoiceHandle;
}

type ContextFactory = () => AudioContext;

export class SoundManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private active: { id: string; handle: VoiceHandle } | null = null;
  private readonly listeners = new Set<(activeId: string | null) => void>();

  /** The context factory is injectable so tests can supply a fake. */
  constructor(private readonly createContext: ContextFactory = () => new AudioContext()) {}

  get activeId(): string | null {
    return this.active?.id ?? null;
  }

  /** Subscribe to active-sound changes; returns an unsubscribe function. */
  onChange(listener: (activeId: string | null) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Start `id` if idle, stop it if playing; switching ids stops the old one. */
  async toggle(id: string, voice: Voice): Promise<void> {
    if (this.active?.id === id) {
      this.stop();
      return;
    }
    this.stop();

    this.context ??= this.createContext();
    this.master ??= this.buildMaster(this.context);
    if (this.context.state === 'suspended') await this.context.resume();

    const handle = voice.start(this.context, this.master, () => this.handleEnded(id));
    this.active = { id, handle };
    this.notify();
  }

  stop(): void {
    if (!this.active) return;
    const { handle } = this.active;
    // Clear first so the voice's onEnded (fired by stop) is a no-op.
    this.active = null;
    handle.stop();
    this.notify();
  }

  private handleEnded(id: string): void {
    if (this.active?.id !== id) return;
    this.active = null;
    this.notify();
  }

  private buildMaster(context: AudioContext): GainNode {
    const master = context.createGain();
    master.gain.value = 1;
    master.connect(context.destination);
    return master;
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.activeId);
  }
}
