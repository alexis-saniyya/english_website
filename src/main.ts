// Self-hosted variable fonts — no CDN requests leave the machine.
import '@fontsource-variable/fraunces';
import '@fontsource-variable/nunito-sans';

// Styles, in cascade order: tokens → base → layout → components.
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/nav.css';
import './styles/hero.css';
import './styles/callouts.css';
import './styles/media.css';
import './styles/scene.css';
import './styles/questions.css';
import './styles/resources.css';
import './styles/footer.css';
import './styles/print.css';

import { initScrollScenes } from './modules/scrollScene';
import { initScrollSpy } from './modules/scrollSpy';
import { initReveal } from './modules/reveal';
import { initSounds } from './modules/audio/init';
import { initHeaderState, initPrintButton } from './modules/chrome';

// Flip the no-js gate: enhanced styles apply only from here on.
document.documentElement.classList.remove('no-js');
document.documentElement.classList.add('js');

initHeaderState();
initScrollSpy();
initReveal();
initScrollScenes();
initSounds();
initPrintButton();
