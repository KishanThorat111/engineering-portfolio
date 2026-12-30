import { Raycaster, Vector2, Vector3, type Group, type PerspectiveCamera } from 'three';

// Front threshold, staff hall, application gallery, shutter and boundary.
// The roof accompanies the gallery. Guide pins alone carry no evidence.
export const layerOf: Record<string, number> = {
  base: 0,
  lower: 1,
  lowerGlass: 1,
  upper: 2,
  upperGlass: 2,
  roof: 2,
  selector: 3,
  isolation: 4,
};
const centers = [
  new Vector3(0, -3, 0),
  new Vector3(0, -2, 5.3),
  new Vector3(0, -1, 13.8),
  new Vector3(13, -5.82, -4),
  new Vector3(18.76, -7.99, -9.6),
];
const marks = [
  new Vector3(-8, -6.8, 0.12),
  new Vector3(-7, -5, 5.15),
  new Vector3(-7, -5, 13.5),
  new Vector3(6.2, -8, -3.65),
  new Vector3(14.5, -11, -9.1),
];
const count = centers.length;
const release = 0.58;
const pitch = 0.52;
const clampIndex = (n: number) => Math.min(count - 1, Math.max(-1, n));
export function atScroll(progress: number) {
  const distance = progress * (release + pitch * count);
  return {
    open: Math.min(distance / release, 1),
    layer: clampIndex(Math.round((distance - release) / pitch) - 1),
  };
}
export const track = (n: number) => (release + pitch * (n + 1)) / (release + pitch * count);

type Options = {
  signal: AbortSignal;
  trigger: HTMLButtonElement;
  jump: (index: number) => void;
  close: () => void;
  wake: () => void;
};
export function inspection({ signal, trigger, jump, close, wake }: Options) {
  const root = document.documentElement;
  const panel = document.querySelector<HTMLElement>('#inspection')!;
  const intro = document.querySelector<HTMLElement>('#identity')!;
  const menu = document.querySelector<HTMLElement>('.atlas-menu')!;
  const reader = document.querySelector<HTMLElement>('.atlas-reader')!;
  const rows = [...panel.querySelectorAll<HTMLButtonElement>('.assembly-row')];
  const stops = [...panel.querySelectorAll<HTMLButtonElement>('.stop')];
  const pages = [...panel.querySelectorAll<HTMLElement>('[data-page]')];
  const pins = [...document.querySelectorAll<HTMLButtonElement>('[data-pin]')];
  const message = document.querySelector<HTMLElement>('.scene-announcement')!;
  const names = rows.map((b) => b.textContent!.trim());
  const stage = panel.parentElement!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = { signal };
  const ray = new Raycaster(),
    ndc = new Vector2(),
    point = new Vector3();
  const weights = new Float32Array(count);
  const emphasis = new Float32Array(count);
  let active = false,
    index = -1,
    hover = -1,
    armed = false;
  let timer = 0,
    pointed = -1;
  const clearTimer = () => window.clearTimeout(timer);
  signal.addEventListener('abort', clearTimer, { once: true });

  function hint(n: number) {
    if (n === hover) return;
    hover = n;
    rows.forEach((row, i) => {
      row.toggleAttribute('data-lit', i === n);
      pins[i]!.toggleAttribute('data-lit', i === n);
    });
    wake();
  }
  function enter(n: number, focus = false) {
    const changed = index !== n;
    const previous = index;
    const needsFocus =
      focus ||
      (panel.contains(document.activeElement) &&
        (menu.contains(document.activeElement) ||
          n < 0 ||
          pages.some((p) => p.contains(document.activeElement))));
    index = n;
    clearTimer();
    pointed = -1;
    hint(-1);
    menu.hidden = n >= 0;
    reader.hidden = n < 0;
    root.dataset.layer = n < 0 ? 'overview' : String(n + 1);
    pages.forEach((p, i) => {
      p.hidden = i !== n;
      stops[i]!.setAttribute('aria-pressed', String(i === n));
    });
    if (changed) {
      panel.querySelectorAll('details').forEach((d) => (d.open = false));
      panel.scrollTop = 0;
    }
    if (active) {
      message.textContent = n < 0 ? 'Clinical operations. All layers.' : names[n]!;
      if (needsFocus)
        (n < 0 ? rows[Math.max(previous, 0)] : stops[n])!.focus({ preventScroll: true });
    }
    wake();
  }
  function show(visible: boolean) {
    if (visible === active) return;
    active = visible;
    root.toggleAttribute('data-inspecting', visible);
    panel.inert = !visible;
    if (visible && intro.contains(document.activeElement)) armed = true;
    intro.inert = visible;
    if (visible) {
      enter(index, armed);
      armed = false;
    } else {
      if (location.hash === '#inspection') {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
      if (panel.contains(document.activeElement)) trigger.focus({ preventScroll: true });
      enter(-1);
      delete root.dataset.layer;
      message.textContent = '';
    }
  }
  const select = (n: number, focus = false) => {
    if (!active) return;
    enter(n, focus);
    jump(n);
  };
  for (const b of panel.querySelectorAll<HTMLButtonElement>('[data-select]')) {
    const n = Number(b.dataset.select);
    b.addEventListener('click', (e) => select(n, e.detail === 0), events);
    if (b.classList.contains('stop')) {
      // Stable rail positions allow dwell-to-inspect without a moving target.
      b.addEventListener(
        'pointerenter',
        (e) => {
          if (
            e.pointerType !== 'mouse' ||
            reduced.matches ||
            !active ||
            n === index ||
            panel.querySelector('details[open]')
          )
            return;
          clearTimer();
          timer = window.setTimeout(() => select(n), 270);
        },
        events,
      );
      b.addEventListener('pointerleave', clearTimer, events);
    }
  }
  rows.forEach((row, i) => {
    const pin = pins[i]!;
    for (const target of [row, pin]) {
      target.addEventListener('pointerenter', () => hint(i), events);
      target.addEventListener('pointerleave', () => hint(-1), events);
    }
    row.addEventListener('focus', () => hint(i), events);
    row.addEventListener('blur', () => hint(-1), events);
    // Hold the target under the pointer while the camera eases towards it.
    // Stationary pointers after a programmatic jump cannot start a preview.
    pin.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse' || reduced.matches || !active || index >= 0 || pointed === i)
          return;
        pointed = i;
        clearTimer();
        timer = window.setTimeout(() => select(i), 620);
      },
      events,
    );
    pin.addEventListener(
      'pointerleave',
      () => {
        pointed = -1;
        clearTimer();
      },
      events,
    );
    pin.addEventListener('pointerdown', clearTimer, events);
    pin.addEventListener('click', () => select(i), events);
  });
  panel.querySelectorAll('details').forEach((d) =>
    d.addEventListener(
      'toggle',
      () => {
        if (!d.open) return;
        panel.querySelectorAll('details').forEach((other) => {
          if (other !== d) other.open = false;
        });
        const excess = d.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom;
        if (excess > 0) panel.scrollTop += excess + 10;
      },
      events,
    ),
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') {
        if (active && index >= 0) select(-1, true);
        else close();
        return;
      }
      if (!active) return;
      const next = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      const prev = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      if (!next && !prev && e.key !== 'Home' && e.key !== 'End' && !/^[1-5]$/.test(e.key)) return;
      if (panel.querySelector('details[open]') && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))
        return;
      e.preventDefault();
      const n = next
        ? index + 1
        : prev
          ? index - 1
          : e.key === 'Home'
            ? -1
            : e.key === 'End'
              ? count - 1
              : Number(e.key) - 1;
      if (n < -1) close();
      else select(clampIndex(n), true);
    },
    events,
  );

  // Raycast only on actual pointer input, excluding hidden and decorative meshes.
  function pick(x: number, y: number, model: Group, camera: PerspectiveCamera) {
    if (!active) return -1;
    ndc.set(x, y);
    ray.setFromCamera(ndc, camera);
    const visible = model.children.filter((o) => o.visible && layerOf[o.name] !== undefined);
    const hit = ray.intersectObjects(visible, false)[0];
    return hit ? (layerOf[hit.object.name] ?? -1) : -1;
  }
  function frame(camera: PerspectiveCamera, portrait: boolean, dt: number, open: number) {
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 8.5);
    const viewing = active && index >= 0;
    let strength = 0;
    for (let i = 0; i < count; i++) {
      const w = weights[i]!;
      const goal =
        active && index === i
          ? 1
          : active && !viewing && hover === i && !reduced.matches
            ? 0.095
            : 0;
      weights[i] = w + (goal - w) * follow;
      const v = emphasis[i]!;
      emphasis[i] = v + ((viewing ? index === i : hover === i) ? 1 - v : -v) * follow;
      strength += weights[i]!;
    }
    // Reframe about a physical point through the existing calibrated lens.
    // Keeping the view direction preserves the projective lighting bakes.
    const mat = camera.projectionMatrix.elements;
    let offsetX = 0,
      offsetY = 0,
      zoom = 1;
    const gain = portrait
      ? Math.max(1.02, Math.min(1.65, camera.aspect * 2.04))
      : Math.min(1.45, camera.aspect * 0.78);
    for (let i = 0; i < count; i++) {
      const w = weights[i]!;
      if (w < 0.0001) continue;
      point.copy(centers[i]!).project(camera);
      const scale = 1 + gain * (i >= 3 ? 1.04 : 0.68);
      zoom += (scale - 1) * w;
      offsetX += w * ((portrait ? 0.04 : 0.41) - scale * point.x);
      offsetY += w * ((portrait ? -0.358 : 0.036) - scale * point.y);
    }
    if (strength > 0.0001) {
      mat[0]! *= zoom;
      mat[5]! *= zoom;
      mat[8] = mat[8]! * zoom - offsetX;
      mat[9] = mat[9]! * zoom - offsetY;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    if (active && index === -1 && open > 0.88) {
      const width = stage.clientWidth,
        height = stage.clientHeight;
      for (let i = 0; i < count; i++) {
        if (pointed === i) continue;
        point.copy(marks[i]!).project(camera);
        const x =
          ((1 + point.x) * width) / 2 - (portrait ? Math.min(width * 0.077, 36) : width * 0.038);
        const y =
          ((1 - point.y) * height) / 2 +
          (portrait && height < 740 ? (i === 0 ? 6 : i === 1 ? -2 : 0) : 0);
        pins[i]!.style.transform =
          'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)';
      }
    }
    return Math.min(1, strength);
  }
  return {
    show,
    enter,
    select,
    hint,
    pick,
    frame,
    emphasis,
    weights,
    get active() {
      return active;
    },
    get index() {
      return index;
    },
    arm(value: boolean) {
      armed = value;
    },
  };
}

export function readingMode() {
  const trigger = document.querySelector<HTMLButtonElement>('#read-layers')!;
  const controller = new AbortController();
  function set(open: boolean) {
    ui.show(open);
    trigger.setAttribute('aria-expanded', String(open));
    trigger.textContent = open ? 'Close layers' : 'Read layers';
  }
  const ui = inspection({
    signal: controller.signal,
    trigger,
    jump: () => {},
    wake: () => {},
    close: () => set(false),
  });
  trigger.addEventListener(
    'click',
    (e) => {
      ui.arm(e.detail === 0);
      set(!ui.active);
    },
    { signal: controller.signal },
  );
}
