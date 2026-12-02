// Input: A/D or arrows move the body stick, mouse slides the lamp and
// sets its distance, click (or J) swings the arm stick, SPACE trims the
// wick, R restarts, M mutes, Enter starts. Touch: drag = lamp, tap =
// swing. Input answers the same frame — queued verbs are consumed by
// the next sim step (max 1/120 s later).

export function makeInput() {
  return {
    left: false, right: false,
    swingQueued: false, trimQueued: false,
    mouseX: 640, mouseY: 300, mouseIn: false,
    startQueued: false, restartQueued: false,
  };
}

export function bindInput(input, canvas, onMute) {
  const toCanvas = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (1280 / r.width),
      y: (clientY - r.top) * (720 / r.height),
    };
  };
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') input.left = true;
    else if (k === 'd' || k === 'arrowright') input.right = true;
    else if (k === 'j') input.swingQueued = true;
    else if (k === ' ') { input.trimQueued = true; ev.preventDefault(); }
    else if (k === 'r') input.restartQueued = true;
    else if (k === 'enter') input.startQueued = true;
    else if (k === 'm') onMute && onMute();
  });
  window.addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') input.left = false;
    else if (k === 'd' || k === 'arrowright') input.right = false;
  });
  canvas.addEventListener('mousemove', (ev) => {
    const p = toCanvas(ev.clientX, ev.clientY);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
  });
  canvas.addEventListener('mousedown', (ev) => {
    const p = toCanvas(ev.clientX, ev.clientY);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
    input.swingQueued = true;
  });
  canvas.addEventListener('touchmove', (ev) => {
    const t = ev.touches[0];
    const p = toCanvas(t.clientX, t.clientY);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
    ev.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchstart', (ev) => {
    const t = ev.touches[0];
    const p = toCanvas(t.clientX, t.clientY);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
    input.swingQueued = true;
  }, { passive: true });
}
