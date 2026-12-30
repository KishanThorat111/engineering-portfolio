// Touch screens have no hover camera. Show the actual closed frame while the
// visitor reads. Start the renderer on the first gesture, preserving its intent.
export function startScene() {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
  const control = document.querySelector<HTMLButtonElement>('#inspect')!;
  const preview = matchMedia('(pointer: coarse) and (orientation: portrait)').matches;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  let starting = false;
  let requested = location.hash === '#inspection';
  if (requested) control.setAttribute('aria-busy', 'true');
  function settled(ready: boolean) {
    listeners.abort();
    control.removeAttribute('aria-busy');
    if (requested) {
      requested = false;
      const target = ready ? control : document.querySelector<HTMLButtonElement>('#read-layers')!;
      target.focus({ preventScroll: true });
      if (!root.hasAttribute('data-inspecting')) target.click();
    }
  }
  async function begin() {
    if (starting) return;
    starting = true;
    try {
      const { mount } = await import('./start');
      mount(settled);
    } catch {
      listeners.abort();
      delete root.dataset.scene;
      control.removeAttribute('aria-busy');
      canvas.dataset.state = 'fallback';
      const link = document.querySelector<HTMLButtonElement>('#read-layers')!;
      link.textContent = 'Read case study';
      link.addEventListener('click', () => location.assign('/systems/hospital-operations/'));
      if (requested) location.replace('/systems/hospital-operations/#architecture');
    }
  }
  if (!preview) {
    void begin();
    return;
  }
  root.dataset.scene = 'preview';
  canvas.dataset.state = 'preview';
  control.disabled = false;
  control.addEventListener(
    'click',
    (event) => {
      event.stopImmediatePropagation();
      requested = true;
      control.setAttribute('aria-busy', 'true');
      void begin();
    },
    { ...options, capture: true },
  );
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (!(event.target instanceof Element && event.target.closest('a'))) void begin();
    },
    options,
  );
  window.addEventListener('keydown', begin, options);
  window.addEventListener('scroll', begin, options);
  window.addEventListener('orientationchange', begin, options);
  if (scrollY || requested) void begin();
}
