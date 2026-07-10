import { SoundManager, type Voice } from './engine';
import { shushVoice } from './voices/shush';
import { heartbeatVoice } from './voices/heartbeat';
import { lullabyVoice } from './voices/lullaby';

/** Registry of page sounds; button data-sound-toggle values must match. */
const VOICES: Record<string, Voice> = {
  shush: shushVoice,
  heartbeat: heartbeatVoice,
  lullaby: lullabyVoice,
};

/**
 * Wire every [data-sound-toggle] button to the shared SoundManager and keep
 * all buttons' pressed state, label, and equalizer bars in sync with it.
 * The manager is injectable so integration tests can pass a fake context.
 */
export function initSounds(root: Document = document, manager = new SoundManager()): void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')];
  if (buttons.length === 0) return;

  const render = (activeId: string | null) => {
    for (const button of buttons) {
      const id = button.dataset['soundToggle'] ?? '';
      const playing = id === activeId;
      const label = button.querySelector('[data-sound-label]');
      button.setAttribute('aria-pressed', String(playing));
      button.closest('.sound')?.classList.toggle('is-playing', playing);
      if (label) {
        label.textContent = (playing ? button.dataset['labelActive'] : button.dataset['labelIdle']) ?? '';
      }
    }
  };

  manager.onChange(render);

  for (const button of buttons) {
    const id = button.dataset['soundToggle'] ?? '';
    const voice = VOICES[id];
    if (!voice) continue;
    button.addEventListener('click', () => {
      void manager.toggle(id, voice);
    });
  }
}
