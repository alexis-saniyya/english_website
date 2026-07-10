import { progressThrough, progressToStep } from '../utils/math';
import { prefersReducedMotion, onMotionPreferenceChange } from '../utils/motion';
import { rafThrottle } from '../utils/raf';

/**
 * Scroll scenes power the Apple-style storytelling moments:
 *
 * - mode "progress" (hero): writes a 0..1 `--scene-progress` custom property
 *   as the element scrolls out of view; CSS maps it onto parallax transforms.
 * - mode "steps" (swaddle): the element is a tall track whose inner content is
 *   pinned with `position: sticky`; scroll progress is quantized into
 *   `data-scene-step`, and CSS cross-fades the matching frame.
 *
 * Everything is gated on prefers-reduced-motion: when reduced, scenes revert
 * to their static, fully readable layout.
 */

interface SceneGeometry {
  /** rect.top relative to the viewport */
  top: number;
  /** total element height */
  height: number;
  /** viewport height */
  viewport: number;
}

/** Progress for a pinned scene: how far the sticky window has traveled the track. */
export function pinnedSceneProgress({ top, height, viewport }: SceneGeometry): number {
  return progressThrough(-top, height - viewport);
}

/** Progress for a flow scene (hero): how far it has scrolled toward off-screen. */
export function flowSceneProgress({ top, height }: SceneGeometry): number {
  return progressThrough(-top, height);
}

export function initScrollScenes(root: Document = document): () => void {
  const scenes = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
  if (scenes.length === 0) return () => undefined;

  const update = rafThrottle(() => {
    const viewport = window.innerHeight;
    for (const scene of scenes) {
      const rect = scene.getBoundingClientRect();
      const geometry = { top: rect.top, height: rect.height, viewport };

      if (scene.dataset['sceneMode'] === 'steps') {
        const stepCount = Number(scene.dataset['sceneSteps'] ?? '0');
        const progress = pinnedSceneProgress(geometry);
        scene.dataset['sceneStep'] = String(progressToStep(progress, stepCount));
      } else {
        const progress = flowSceneProgress(geometry);
        scene.style.setProperty('--scene-progress', progress.toFixed(4));
      }
    }
  });

  const enable = () => {
    for (const scene of scenes) {
      if (scene.dataset['sceneMode'] === 'steps') {
        scene.classList.add('scene--pinned');
        scene.style.setProperty('--scene-step-count', scene.dataset['sceneSteps'] ?? '4');
      }
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  };

  const disable = () => {
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
    for (const scene of scenes) {
      scene.classList.remove('scene--pinned');
      scene.style.removeProperty('--scene-progress');
      delete scene.dataset['sceneStep'];
    }
  };

  if (!prefersReducedMotion()) enable();

  const unsubscribe = onMotionPreferenceChange((reduced) => {
    if (reduced) {
      disable();
    } else {
      enable();
    }
  });

  return () => {
    disable();
    unsubscribe();
  };
}
