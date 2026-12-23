import './contact.js';

const buttons = [...document.querySelectorAll('[data-facet]')];
const articles = [...document.querySelectorAll('.readout article')];
const screen = document.querySelector('.screen');
const canvas = document.getElementById('scene');

let current = 'security';
let scene = null;

function select(key) {
  current = key;
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.facet === key)));
  articles.forEach((a) => a.classList.toggle('on', a.id === key));
  scene?.focus(key);
}
buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset.facet)));

const hasWebGL = !!document.createElement('canvas').getContext('webgl2');

// The page works without the scene, so it only loads once everything else has.
async function loadScene() {
  screen.hidden = false;
  try {
    const { createScene } = await import('./scene.js');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scene = createScene(canvas, { still, onPick: select });
    scene.focus(current);
  } catch (err) {
    console.warn('3D scene unavailable', err);
    screen.hidden = true;
  }
}
if (hasWebGL) {
  if (document.readyState === 'complete') loadScene();
  else addEventListener('load', loadScene);
}
