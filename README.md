# Close to You: Soothing & Bonding in the NICU

An interactive, scroll-driven, multimodal guide for parents of monitored babies in the NICU:
how to work around the equipment, hold skin-to-skin, soothe gently, swaddle (where allowed),
and, most importantly, what to ask the care team. It combines text, illustration, animation,
and synthesized sound.

Built for ENGL2120 Professional and Technical Communication, engineered like a production site.

## Stack

- **Vite + TypeScript (strict)**, no runtime framework: a content page ships content, not a VDOM.
- **Semantic HTML first**: all copy lives in `index.html`; JavaScript only *enhances*
  (progressive enhancement: the page is fully readable with JS disabled).
- **Hand-rolled scroll engine**: no animation libraries; `IntersectionObserver` plus one
  rAF-throttled scroll listener drive everything.
- **On-device audio**: three comfort sounds (shush, heartbeat, lullaby) synthesized with the
  Web Audio API, so no audio files and no third-party requests.
- **Self-hosted fonts** (`@fontsource`): zero external requests at runtime.
- **Vitest** for unit tests (pure logic) and integration tests (real page markup + module wiring).

## Commands

```bash
npm install
npm run dev               # dev server at http://127.0.0.1:5173
npm run build             # typecheck + production build to dist/
npm run preview           # serve the production build at http://127.0.0.1:4173
npm test                  # all tests
npm run test:unit         # pure-logic tests
npm run test:integration  # page + wiring tests
npm run typecheck         # tsc --noEmit
```

## Architecture

```
index.html                  All content, semantic and accessible (WCAG AA)
src/
  main.ts                   Entry: imports styles, boots modules, flips no-js to js
  styles/
    tokens.css              Design tokens: color (light+dark), type, space, motion
    base.css                Reset, typography, focus, reduced-motion handling
    layout.css              Container, section rhythm, grids, reveal animation
    nav.css ...             One file per component
    resources.css           External reference cards (References and resources)
    print.css               Prints only the "questions for our nurse" card
  modules/
    scrollScene.ts          Apple-style scenes: hero parallax + pinned swaddle steps
    scrollSpy.ts            Nav highlighting (pure selectActiveId + DOM glue)
    reveal.ts               IntersectionObserver fade/rise reveals
    audio/
      engine.ts             SoundManager: one AudioContext, one active sound at a time
      envelope.ts           Shared gain-envelope scheduling
      voices/               shush (filtered noise), heartbeat (lub-dub), lullaby (melody)
      init.ts               Wires [data-sound-toggle] buttons to the manager
    chrome.ts               Header shadow, print button
  utils/                    clamp / progress math, rAF throttle, motion preference
  assets/illustrations/     Self-contained looping SVG "clips"
tests/
  unit/                     Pure functions: math, scenes, spy, envelopes, SoundManager
  integration/              Real index.html in jsdom: structure, sounds, scenes, spy, print
  helpers/                  Page loader, browser stubs, fake Web Audio implementation
```

### Sound

Each sound button (`[data-sound-toggle]`) routes through one `SoundManager`. Starting a
sound stops whichever was playing, so the page never layers noise. Every voice is
synthesized at whisper volume:

- **Shush** (soothing section): band-filtered noise swelling in a breath rhythm.
- **Heartbeat** (skin-to-skin section): a 58 bpm lub-dub, the sound a baby hears on a chest.
- **Lullaby** (footer): a slow original pentatonic phrase on soft sine tones.

### Scroll behavior

Two scene modes, both computed by `scrollScene.ts` and rendered by CSS
(transform/opacity only, so no layout thrash):

- `data-scene-mode="progress"` (hero): writes `--scene-progress` 0 to 1; CSS maps it onto
  layered parallax drift and copy fade.
- `data-scene-mode="steps"` (swaddle): a tall track pins its content with
  `position: sticky` and quantizes progress into `data-scene-step`; CSS cross-fades the
  four swaddle illustration frames.

All motion is gated behind `prefers-reduced-motion`; with it enabled (or without JS)
the swaddle scene renders as a static, labeled 4-frame grid.

## Accessibility

- Landmarks, one `h1`, ordered heading levels, skip link, visible focus rings.
- Scroll spy sets `aria-current` on nav links; sound buttons expose `aria-pressed`.
- Meaning is never conveyed by color alone; contrast meets WCAG AA in light and dark themes.
- Touch targets are at least 44px; body text is 17px+ with 1.65 line-height, ~65ch measure.
- Every illustration has alt text or `<title>/<desc>`; decorative art is `aria-hidden`.

## Security

- **CSP via meta tag**: `default-src 'self'`; scripts self-only, no inline script,
  `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`.
- No third-party requests at runtime (fonts self-hosted, audio synthesized on-device).
- Dev/preview servers bind to `127.0.0.1` only, never exposed to the network.
- Every external link (the AAP source and the References section) uses
  `rel="noopener noreferrer"`; global `referrer: no-referrer`.
- No forms, no storage, no cookies, no dynamic HTML injection (`innerHTML` unused).
- `npm audit`: 0 vulnerabilities.

## Adding real video clips later

Each looping SVG `<figure class="clip">` is a stand-in for course video footage. To swap
one in, replace the `<img>` with:

```html
<video src="/clips/cords.mp4" poster="/clips/cords-poster.jpg" muted loop playsinline controls></video>
```

and keep the `figcaption`. The CSP already permits same-origin media.

## Content note

This guide shares comfort techniques, not medical advice. The recurring "Check with your
nurse" badge is the point of the piece: the care team always goes first.
