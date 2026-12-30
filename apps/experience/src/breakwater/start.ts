import { createElement } from 'react';
import { createRoot, useFrame } from '@react-three/fiber';
import { createStore } from 'zustand/vanilla';
import { gsap } from 'gsap';
import {
  Color,
  DoubleSide,
  Group,
  LinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  BufferAttribute,
  Vector3,
  Vector4,
} from 'three';
import { QualityGovernor, initialTier, type Tier } from '../render/quality';
import { firstPass, unpack } from './mesh';
import * as shaders from './shaders';
import { inspection, layerOf, atScroll, track, readingMode } from './inspection';

const shared = '/breakwater/';
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const radians = Math.PI / 180;

function mix(a: number, b: number, f: number) {
  return a + (b - a) * f;
}
function lens(
  cam: PerspectiveCamera,
  portrait: boolean,
  aspect: number,
  open = 0,
  x = 0,
  y = 0,
  reference = false,
) {
  const a = (mix(portrait ? 33 : 39.5, 26, open) + x * (1.35 + open * 2.8)) * radians;
  const tilt = (mix(portrait ? -6.45 : -4.92, 26, open) + y * (0.6 + open * 1.9)) * radians;
  const height = mix(portrait ? 5.34 : 5.26, 4.06, open);
  const focal = portrait ? 41 : 30.6;
  const width = portrait ? 26.7 : 47.64;
  const distance = mix((width * focal) / 36, (51.8 * 71) / 36, open);
  const cx = 6.9 * open,
    cy = -2.4 * open;
  cam.up.set(0, 0, 1);
  cam.position.set(
    cx + Math.sin(a) * Math.cos(tilt) * distance,
    cy - Math.cos(a) * Math.cos(tilt) * distance,
    height + Math.sin(tilt) * distance,
  );
  cam.lookAt(cx, cy, height);
  cam.aspect = aspect;
  const fit = reference ? 1 : portrait ? Math.max(1, aspect / 0.496) : Math.max(1, aspect / 1.84);
  const spread = reference
    ? 1
    : portrait
      ? Math.max(1.14, aspect * 2.45)
      : Math.max(1.71, aspect * 1.32);
  cam.fov = (2 * Math.atan(mix((18 * fit) / focal, (18 * spread) / 71, open) / aspect)) / radians;
  cam.updateProjectionMatrix();
  const dx = portrait
      ? 0.044 + (reference ? 0 : Math.min(0.065, Math.max(0, aspect - 0.52) * 0.27))
      : 0.23,
    dy = portrait ? -0.079 : -0.021;
  const targetX = reference ? 0.005 : portrait ? 0.047 : 0.202;
  const targetY = reference ? 0 : portrait ? -0.167 : 0.034;
  cam.projectionMatrix.elements[8] = -2 * (mix(dx, targetX, open) - x * 0.006);
  cam.projectionMatrix.elements[9] =
    -2 *
    (mix(
      dy * aspect + (reference ? 0 : portrait ? -0.056 + Math.max(0, aspect - 0.5) * 0.086 : 0.074),
      targetY,
      open,
    ) +
      y * 0.006);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.updateMatrixWorld();
}

// Registration of the shell, shutter, isolation carrier and guide fixtures in
// Blender's inspection pose. Project each vertex once, before its first draw.
const parts: Record<string, [number, number, number, number]> = {
  roof: [0, 0, 8.68, 1],
  upper: [0, 0, 5.47, 1],
  lower: [0, 0, 2.7, 1],
  base: [0, 0, 0.3, 1],
  selector: [13, -5.82, -4.2, 1.19],
  isolation: [18.76, -7.99, -9.72, 1.19],
  datums: [0, 0, 0, 1],
  shore: [0, 0, -7, 1],
};
function register(model: Group) {
  const cam = new PerspectiveCamera(45, 1, 0.08, 560);
  lens(cam, false, 1, 1, 0, 0, true);
  const v = new Vector3();
  for (const obj of model.children) {
    if (!(obj instanceof Mesh)) continue;
    const key = obj.name.replace('Glass', '');
    const pose = parts[key]!;
    obj.userData.pose = pose;
    const coord = obj.geometry.getAttribute('position');
    const uv = new Float32Array(coord.count * 2);
    for (let i = 0; i < coord.count; i++) {
      v.fromBufferAttribute(coord, i).multiplyScalar(pose[3]);
      v.x += pose[0];
      v.y += pose[1];
      v.z += pose[2];
      v.project(cam);
      uv[i * 2] = 0.5 + 0.5 * v.x;
      uv[i * 2 + 1] = 0.5 + 0.5 * v.y;
    }
    obj.geometry.setAttribute('sectionUV', new BufferAttribute(uv, 2));
  }
}

export function mount(onSettled: (ready: boolean) => void) {
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
  const control = document.querySelector<HTMLButtonElement>('#inspect')!;
  const pairing = document.querySelector<HTMLDetailsElement>('#pairing-preview')!;
  // Keep the local demo out of the critical path and the public site.
  let installed = false;
  pairing.addEventListener('toggle', async () => {
    if (!pairing.open || installed || location.origin !== 'http://127.0.0.1:4321') return;
    installed = true;
    const status = document.getElementById('pair-status')!;
    status.textContent = 'Starting local demo…';
    try {
      const modulePath = '/pair/client.js';
      const client = await import(/* @vite-ignore */ modulePath);
      client.startDesktop();
      document.getElementById('pair-alternative')!.hidden = true;
    } catch {
      installed = false;
      status.textContent = 'Local Worker unavailable. Reopen pairing when the preview is running.';
    }
  });
  function fallback() {
    if (canvas.dataset.state === 'fallback') return;
    canvas.dataset.state = 'fallback';
    document.documentElement.removeAttribute('data-inspecting');
    delete document.documentElement.dataset.layer;
    document.getElementById('identity')!.inert = false;
    document.getElementById('inspection')!.inert = true;
    readingMode();
    control.disabled = true;
    delete document.documentElement.dataset.scene;
    canvas.style.visibility = 'visible';
    onSettled(false);
  }
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!context) {
    fallback();
    return;
  }
  boot(canvas, control, context, fallback, onSettled).catch((error) => {
    console.error(error);
    fallback();
  });
}

async function boot(
  canvas: HTMLCanvasElement,
  control: HTMLButtonElement,
  context: WebGL2RenderingContext,
  fallback: () => void,
  onSettled: (ready: boolean) => void,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const settings = createStore(() => ({ x: 0, y: 0, open: 0 }));
  const gl = new WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  const root = createRoot(canvas);
  const camera = new PerspectiveCamera(45, 1, 0.08, 560);
  const reference = new PerspectiveCamera(45, 1, 0.08, 560);
  const scene = new Scene();
  scene.background = new Color(0x0c131e);
  const initial = initialTier() === 2 && navigator.hardwareConcurrency >= 8 ? 3 : initialTier();
  const governor = new QualityGovernor(initial, (tier) => size(tier));
  let portrait = canvas.clientWidth <= canvas.clientHeight,
    aspect = 1,
    ready = false,
    dead = false;
  const loader = new TextureLoader();
  const load = (path: string) => loader.loadAsync(shared + path);
  const file = () => (portrait ? 'mobile' : 'hero');
  const [sky, first, grain] = await Promise.all([
    load('sky.webp'),
    load(file() + '-first.webp'),
    load('grain.webp'),
  ]);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  sky.flipY = false;
  sky.wrapS = RepeatWrapping;
  sky.minFilter = LinearFilter;
  sky.generateMipmaps = false;
  const hand = new Vector2(),
    viewport = new Vector2(),
    basis = new Matrix4();
  const mirror = new WebGLRenderTarget(768, 432);
  const lift = new Float32Array(5);
  const ranks = [0, 1, 2, -1, -2];
  const deckLift = new Vector4();
  const uniforms = {
    deckLift: { value: deckLift },
    second: { value: grain },
    secondReady: { value: 0 },
    reflected: { value: mirror.texture },
    skyMap: { value: sky },
    atlas: { value: first },
    grain: { value: grain },
    reference: { value: basis },
    cameraMatrixWorldForSky: { value: camera.matrixWorld },
    time: { value: 0 },
    ticket: { value: 0 },
    changed: { value: -10 },
    viewport: { value: viewport },
    portrait: { value: Number(portrait) },
    opening: { value: 0 },
    hand: { value: hand },
  };
  const skyMaterial = new ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: 'uniform mat4 cameraMatrixWorldForSky;\n' + shaders.skyVertex,
    fragmentShader: shaders.skyFragment,
  });
  const dome = new Mesh(new PlaneGeometry(2, 2), skyMaterial);
  dome.frustumCulled = false;
  dome.renderOrder = 9;
  const water = new Mesh(
    new PlaneGeometry(390, 390),
    new ShaderMaterial({
      uniforms,
      vertexShader: shaders.waterVertex,
      fragmentShader: shaders.waterFragment,
    }),
  );
  water.position.z = -1.83;
  water.renderOrder = 6;
  function material(detail: boolean, optical = 0, glazing = false) {
    return new ShaderMaterial({
      uniforms: {
        ...uniforms,
        optical: { value: optical },
        level: { value: -1 },
        accent: { value: 0 },
        recession: { value: 0 },
      },
      vertexColors: detail,
      side: DoubleSide,
      transparent: glazing,
      depthWrite: !glazing,
      forceSinglePass: true,
      defines: { ...(detail ? { DETAIL: 1 } : {}), ...(glazing ? { GLAZING: 1 } : {}) },
      vertexShader: shaders.architectureVertex,
      fragmentShader: shaders.architectureFragment,
    });
  }
  const simple = [material(false), material(false, 1), material(false, 2)] as const;
  const mats = {
    house: material(true),
    glazing: material(true, 0, true),
    shutter: material(true, 1),
    boundary: material(true, 2),
  };
  let model = firstPass(...simple);
  register(model);
  scene.add(dome, water, model);
  await root.configure({
    gl,
    scene,
    camera,
    flat: true,
    frameloop: 'demand',
    dpr: 1,
    size: { width: canvas.clientWidth, height: canvas.clientHeight, top: 0, left: 0 },
  });
  // R3F sets a fixed pixel style at configure time. CSS owns the viewport
  // and the observer below only updates the backing store.
  canvas.style.removeProperty('width');
  canvas.style.removeProperty('height');
  const controller = new AbortController();
  const signal = controller.signal;

  const events = { passive: true, signal };
  const pose = { open: 0 };
  let wake = () => {};
  window.addEventListener(
    'pair-state',
    (event) => {
      const phase = (event as CustomEvent<string>).detail;
      uniforms.ticket.value = ['', 'reported', 'acknowledged', 'resolved'].indexOf(phase);
      uniforms.changed.value = reduced.matches ? -10 : uniforms.time.value;
      wake();
    },
    events,
  );
  let revision = 0;
  function replace(tex: Texture<HTMLImageElement>) {
    const old = uniforms.atlas.value;
    uniforms.atlas.value = tex;
    if (old !== uniforms.grain.value) old.dispose();
    wake();
  }
  async function resample(high: boolean) {
    const epoch = ++revision;
    const tex = await load(file() + (high ? '-bake.webp' : '-first.webp'));
    if (dead || revision !== epoch) {
      tex.dispose();
      return;
    }
    tex.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    replace(tex);
  }
  function size(tier: Tier) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const last = portrait;
    aspect = w / h;
    portrait = aspect <= 1;
    uniforms.portrait.value = Number(portrait);
    lens(reference, portrait, portrait ? 9 / 16 : 16 / 9, 0, 0, 0, true);
    basis.multiplyMatrices(reference.projectionMatrix, reference.matrixWorldInverse);
    const pixels = portrait ? [0, 940000, 1550000, 2700000] : [0, 1830000, 4200000, 8300000];
    const dpr = Math.min(devicePixelRatio, Math.sqrt(pixels[tier]! / (w * h)));
    gl.setDrawingBufferSize(w, h, dpr);
    gl.getDrawingBufferSize(viewport);
    const reflectionHeight = tier === 1 ? 240 : 432;
    mirror.setSize(Math.round(reflectionHeight * aspect), reflectionHeight);
    canvas.dataset.tier = String(tier);
    if (last !== portrait)
      resample(true).catch(() => {
        canvas.dataset.detail = 'limited';
      });
    wake();
  }
  size(initial);
  const resize = new ResizeObserver(() => {
    size(governor.tier);
    if (ready && ui.active) align(track(ui.index));
    governor.resetWindow();
  });
  resize.observe(canvas);
  function release(group: Group) {
    group.children.forEach((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
  }
  async function stream() {
    // The first gaze and all high-frequency normals are already present.
    const layers = unpack(shared + 'pavilion.glb', mats).then(async (detailed) => {
      if (dead) {
        release(detailed);
        return;
      }
      register(detailed);
      // Warm the opaque and transparent shader variants before the swap.
      await gl.compileAsync(detailed, camera, scene);
      if (dead) {
        release(detailed);
        return;
      }
      scene.remove(model);
      release(model);
      simple.forEach((mat) => mat.dispose());
      model = detailed;
      scene.add(model);
      wake();
    });
    const cut = load('section-bake.webp').then((tex) => {
      if (dead) {
        tex.dispose();
        return;
      }
      uniforms.second.value = tex;
      uniforms.secondReady.value = 1;
      wake();
    });
    const results = await Promise.allSettled([layers, resample(true), cut]);
    const failure = results.find((r) => r.status === 'rejected');
    if (failure?.status === 'rejected') console.warn('Detail unavailable', failure.reason);
    if (dead) return;
    if (failure) document.getElementById('motion-note')!.textContent = 'Local · reduced detail';
    canvas.dataset.detail = failure ? 'limited' : 'ready';
    governor.resetWindow();
    wake();
  }

  let alignedScroll: number | undefined;
  const ui = inspection({
    signal,
    trigger: control,
    wake: () => wake(),
    jump: (n) => {
      inspect(1, true);
      align(track(n));
    },
    close: () => inspect(0),
  });
  function align(progress: number) {
    if (reduced.matches) return;
    const range = document.documentElement.scrollHeight - innerHeight;
    const target = Math.round(range * progress);
    if (range > 1 && target !== scrollY) {
      alignedScroll = target;
      window.scrollTo(0, target);
    }
  }
  function inspect(value: number, instant = false) {
    const open = clamp(value);
    settings.setState({ open });
    if (control.getAttribute('aria-pressed') !== String(open > 0.45)) {
      control.setAttribute('aria-pressed', String(open > 0.45));
    }
    gsap.killTweensOf(pose);
    if (!instant) {
      align(open ? track(-1) : 0);
      if (open === 0) ui.show(false);
    }
    if (reduced.matches || instant) {
      pose.open = open;
      wake();
      return;
    }
    gsap.to(pose, { open, duration: 1.18, ease: 'power3.inOut', onUpdate: () => wake() });
    wake();
  }
  function scroll() {
    if (!ready || reduced.matches) return;
    const skip = alignedScroll !== undefined && Math.abs(scrollY - alignedScroll) < 1;
    alignedScroll = undefined;
    if (skip) return;
    const range = document.documentElement.scrollHeight - innerHeight;
    const { open, layer } = atScroll(range > 1 ? scrollY / range : 0);
    if (layer !== ui.index) ui.enter(layer);
    inspect(open, true);
  }
  control.addEventListener(
    'click',
    (event) => {
      const target = settings.getState().open > 0.45 ? 0 : 1;
      ui.arm(event.detail === 0 && target === 1);
      inspect(target);
    },
    { signal },
  );
  window.addEventListener('scroll', scroll, events);
  let drag: { x: number; y: number; start: number; id: number; moved: boolean } | undefined;
  const pointer = (e: PointerEvent) =>
    ui.pick(
      (e.clientX / canvas.clientWidth) * 2 - 1,
      1 - (e.clientY / canvas.clientHeight) * 2,
      model,
      camera,
    );
  let lastHit = 0;
  canvas.addEventListener(
    'pointerleave',
    () => {
      ui.hint(-1);
      canvas.style.cursor = reduced.matches ? 'default' : 'grab';
    },
    events,
  );
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !e.isPrimary || (reduced.matches && !ui.active)) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, start: pose.open, id: e.pointerId, moved: false };
      canvas.style.cursor = 'grabbing';
    },
    events,
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!e.isPrimary) return;
      if (
        !drag &&
        ui.active &&
        e.target === canvas &&
        e.pointerType === 'mouse' &&
        e.timeStamp - lastHit > 42
      ) {
        lastHit = e.timeStamp;
        const n = pointer(e);
        if (ui.index < 0) ui.hint(n);
        canvas.style.cursor = n >= 0 ? 'pointer' : reduced.matches ? 'default' : 'grab';
      }
      if (reduced.matches) return;
      settings.setState({
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      });
      if (drag && drag.id === e.pointerId) {
        if (!drag.moved && Math.hypot(drag.y - e.clientY, drag.x - e.clientX) < 7) return;
        drag.moved = true;
        if (ui.index >= 0) ui.enter(-1);
        const d = drag.y - e.clientY + (drag.x - e.clientX) * 0.83;
        inspect(drag.start + d / Math.min(innerWidth * 0.4, innerHeight * 0.43), true);
      }
    },
    events,
  );
  canvas.addEventListener(
    'pointercancel',
    () => {
      drag = undefined;
      canvas.style.cursor = 'grab';
    },
    events,
  );
  canvas.addEventListener(
    'lostpointercapture',
    (e) => {
      if (!drag) return;
      const moved = drag.moved;
      drag = undefined;
      canvas.style.cursor = reduced.matches ? 'default' : 'grab';
      if (moved) {
        inspect(pose.open > 0.45 ? 1 : 0);
        return;
      }
      if (ui.active) {
        const n = pointer(e);
        if (n >= 0) ui.select(n);
      }
    },
    events,
  );
  document.addEventListener('pointerleave', () => settings.setState({ x: 0, y: 0 }), events);
  reduced.addEventListener(
    'change',
    () => {
      governor.resetWindow();
      hand.set(0, 0);
      canvas.style.cursor = reduced.matches ? 'default' : 'grab';
      settings.setState({ x: 0, y: 0 });
      const target = Number(pose.open > 0.45);
      inspect(target, true);
      align(target ? track(ui.index) : 0);
    },
    events,
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      governor.resetWindow();
      if (!document.hidden) wake();
    },
    events,
  );
  function dispose() {
    if (dead) return;
    dead = true;
    controller.abort();
    resize.disconnect();
    gsap.killTweensOf(pose);
    release(model);
    [
      mirror,
      uniforms.second.value,
      sky,
      first,
      uniforms.atlas.value,
      uniforms.grain.value,
      ...simple,
      skyMaterial,
      water.material,
      ...Object.values(mats),
      dome.geometry,
      water.geometry,
    ].forEach((v) => v.dispose());
    root.unmount();
  }
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) dispose();
    },
    events,
  );
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      dispose();
      fallback();
    },
    events,
  );

  // Material instances are shared by multiple floors. Send the highlight
  // per draw so the selected glass and its metal frame light up together.
  let strength = 0;
  function bindLayer(this: Mesh) {
    const layer = layerOf[this.name] ?? -1;
    const shader = this.material as ShaderMaterial;
    shader.uniforms.level!.value = this.name === 'datums' ? 5 : this.name === 'roof' ? 6 : layer;
    const factor = this.name === 'roof' ? 0.18 : 1;
    shader.uniforms.accent!.value = (ui.emphasis[layer] ?? 0) * factor;
    shader.uniforms.recession!.value = Math.max(0, strength - (ui.weights[layer] ?? 0) * factor);
    shader.uniformsNeedUpdate = true;
  }
  function Driver() {
    useFrame(({ invalidate }, delta) => {
      if (dead || document.hidden) return;
      wake = () => invalidate();
      if (!reduced.matches) {
        governor.sample(delta * 1000);
        uniforms.time.value += Math.min(0.06, delta);
        const { x, y } = settings.getState(),
          alpha = 1 - Math.exp(-delta * 8);
        hand.x += (x - hand.x) * alpha;
        hand.y += (y - hand.y) * alpha;
        invalidate();
      }
      const open = reduced.matches
        ? pose.open
        : uniforms.opening.value +
          (pose.open - uniforms.opening.value) * (1 - Math.exp(-delta * 14));
      uniforms.opening.value = open;
      lens(camera, portrait, aspect, open, hand.x, hand.y);
      ui.show(open > 0.88 && settings.getState().open > 0.85);
      strength = ui.frame(camera, portrait, delta, open);
      const focus = ui.weights;
      for (let i = 0; i < focus.length; i++) {
        let offset = 0;
        for (let j = 0; j < focus.length; j++)
          offset += Math.sign(ranks[i]! - ranks[j]!) * focus[j]! * 4.1;
        lift[i] = offset;
      }
      deckLift.fromArray(lift);
      for (const part of model.children) {
        const [x, y, z, s] = part.userData.pose;
        const layer = layerOf[part.name] ?? -1;
        part.onBeforeRender = bindLayer;
        const offset = lift[layer] ?? 0;
        const optical = part.name === 'selector' || part.name === 'isolation';
        const guide = part.name === 'datums';
        part.visible = optical
          ? open > 0.03
          : guide
            ? open > 0.84
            : part.name !== 'shore' || open < 0.36;
        if (!part.visible) continue;
        const rise = optical ? clamp((open - 0.035) * 1.6) : open;
        part.position.set(
          x * open,
          y * open,
          offset + (guide ? -5 * (1 - open) : optical ? z * open - (1 - rise) * 4 : z * open),
        );
        part.scale.setScalar(s * (guide ? 0.2 + 0.8 * clamp((open - 0.84) * 6.25) : 1));
        if (optical)
          part.rotation.z =
            (part.name === 'selector' ? 1 : -1) * ((open - 1) * 0.98 + hand.x * 0.056);
      }
      water.position.z = -1.83 - open * 13;
      water.visible = open < 0.89;
      let reflected = 0;
      if (water.visible) {
        water.visible = dome.visible = false;
        model.scale.z = -1;
        model.position.z = 2 * water.position.z;
        gl.setRenderTarget(mirror);
        gl.render(scene, camera);
        reflected = gl.info.render.triangles;
        gl.setRenderTarget(null);
        model.scale.z = 1;
        model.position.z = 0;
        water.visible = dome.visible = true;
      }
      gl.render(scene, camera);
      const aperture = open.toFixed(3);
      if (canvas.dataset.aperture !== aperture) {
        canvas.dataset.aperture = aperture;
      }
      if (canvas.dataset.reflected !== String(reflected))
        canvas.dataset.reflected = String(reflected);
      const faces = String(gl.info.render.triangles);
      if (canvas.dataset.triangles !== faces) {
        canvas.dataset.triangles = faces;
        canvas.dataset.draws = String(gl.info.render.calls);
      }
      if (!ready) {
        ready = true;
        document.documentElement.dataset.scene = 'ready';
        canvas.dataset.state = 'ready';
        control.disabled = false;
        canvas.style.cursor = reduced.matches ? 'default' : 'grab';
        performance.mark('hero-ready');
        requestAnimationFrame(() => {
          if (!dead) void stream();
        });
        scroll();
        // Apply an incoming inspection link after restoring the native scroll pose.
        onSettled(true);
      }
    }, 1);
    return null;
  }
  root.render(createElement(Driver));
}
