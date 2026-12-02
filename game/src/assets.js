// Asset loading: processed PNGs from game/assets/ (see ASSETS.md).
// Shadow tints are pre-rendered once at load: the same carved sprite
// filled dark, so shadows on the screen are true silhouettes of the
// leather puppets, never a glow or a blur blob.

const FILES = {
  bg: 'assets/bg-screen.png',
  kayon: 'assets/kayon.png',
  hero: 'assets/hero.png',
  ogre: 'assets/ogre.png',
  dancer: 'assets/dancer.png',
  eater: 'assets/eater.png',
  ninth: 'assets/ninth.png',
  lamp: 'assets/lamp.png',
  kendi: 'assets/kendi.png',
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`asset failed: ${src}`));
    img.src = src;
  });
}

function tinted(img, color) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

export async function loadAssets() {
  const out = {};
  for (const [name, src] of Object.entries(FILES)) out[name] = await loadImage(src);
  out.shadow = {};
  for (const name of ['hero', 'ogre', 'dancer', 'eater', 'ninth', 'kayon']) {
    out.shadow[name] = tinted(out[name], '#1d0f04');
  }
  out.flash = {};
  for (const name of ['ogre', 'dancer', 'eater', 'ninth']) {
    out.flash[name] = tinted(out[name], '#B03A2E');
  }
  return out;
}
