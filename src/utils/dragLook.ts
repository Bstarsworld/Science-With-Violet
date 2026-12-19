// Drag a finger (or the mouse) on the 3D picture to look around. Only a drag that starts on the game's canvas
// counts, so the joystick, buttons and cards keep their touches, and a quick tap is still a tap. The scenes read
// look.yaw (turn left/right, in radians) and look.pitch (higher or lower camera) and put the camera there.
export const look = { yaw: 0, pitch: 0, drag: false };
export const resetLook = () => { look.yaw = 0; look.pitch = 0; look.drag = false; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
let id: number | null = null, lx = 0, ly = 0, moved = 0;
const stopClick = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => {
    if (id !== null || !(e.target instanceof HTMLCanvasElement) || !e.target.closest('[data-game]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    id = e.pointerId; lx = e.clientX; ly = e.clientY; moved = 0;
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 8) return; // still a tap
    look.drag = true;
    const s = 3.4 / clamp(window.innerWidth, 360, 1400); // a drag across the whole screen turns you about 200°
    look.yaw -= dx * s;
    look.pitch = clamp(look.pitch + dy * s * 0.7, -0.35, 0.75);
  }, { passive: true });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    if (look.drag) { // a drag isn't a tap on whatever was under the finger at the end
      window.addEventListener('click', stopClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stopClick, { capture: true }), 250);
    }
    look.drag = false;
  };
  window.addEventListener('pointerup', end, { passive: true });
  window.addEventListener('pointercancel', end, { passive: true });
}
