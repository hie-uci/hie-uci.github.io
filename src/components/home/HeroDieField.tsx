'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import { disposeObject, type StageRuntime } from '@/components/rf/three/stageRuntime';
import { readPalette, subscribeTheme } from '@/components/rf/three/palette';
import Link from '@/components/Link';
import { ELEMENTS, elementPositions, focusPhases, gainAt, reachable, type Point } from '@/lib/beam';
import { imageVariant } from '@/lib/imageLoader';
import { createBeamField } from './beamField';
import { HERO_DIE_DIR, HERO_DIES, type HeroDie } from './heroDies';

interface HeroDieFieldProps {
  /** Called once every die texture is on the GPU and the first frame is drawn. */
  onShown: () => void;
}

const FOV = 30;
const CAMERA_Z = 16;
const PULSE_S = 2.6;
const FADE_IN_S = 1.4;
/** The array's place above the bottom edge of the hero, in px. */
const ARRAY_UP = 58;
/** Without a hand on the pointer for this long, the beam goes round the dies by itself. */
const IDLE_S = 3.5;
const DWELL_S = 2.4;
const WAVE_RATE = 4.4; // radians a second

/** The blurrier a die was in the flat mosaic, the farther back it sits, and the fainter. */
const depthForBlur = (blurPx: number) => 3 - 5.3 * blurPx;
const fadeForBlur = (blurPx: number) => Math.max(0.4, 1.1 - 0.33 * blurPx);

interface DieNode {
  die: HeroDie;
  group: THREE.Group;
  body: THREE.Mesh;
  faceMaterials: THREE.Material[];
  /** The sharp photo over the dim face, shown as far as the beam lights the die. */
  photo: THREE.MeshBasicMaterial;
  /** 0 to 1: rises fast under the beam and fades slowly, like the screen of an old radar. */
  lit: number;
  /** When its echo rings started, in stage time. */
  echo: number;
  glow: THREE.Mesh;
  rings: THREE.Mesh[];
  aspect: number;
  opacity: number;
  phase: number;
  tilt: [number, number];
}

function glowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Hero die field: 2D canvas unavailable for the glow texture.');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

interface DieStyle {
  box: THREE.BoxGeometry;
  plane: THREE.PlaneGeometry;
  ring: THREE.RingGeometry;
  glow: THREE.Texture;
  dark: boolean;
  accent: THREE.Color;
}

/** The die photo redrawn at most 512 px wide with the flat mosaic's blur, so depth still reads as focus. */
function blurredTexture(source: THREE.Texture, die: HeroDie): THREE.CanvasTexture {
  const image = source.image as HTMLImageElement;
  const width = Math.min(512, image.width);
  const height = Math.round((image.height * width) / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Hero die field: 2D canvas unavailable for the die photo.');
  ctx.filter = `blur(${((die.blurPx * width) / die.width).toFixed(2)}px)`;
  ctx.drawImage(image, 0, 0, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** One die: a thin slab with the photo on its face, a glow behind it and two rings for its pulse. */
function buildDie(die: HeroDie, texture: THREE.Texture, sharp: THREE.Texture, index: number, style: DieStyle): DieNode {
  const { dark, accent } = style;
  const image = texture.image as { width: number; height: number };
  const opacity = die.opacity * (dark ? 1.7 : 1.4) * fadeForBlur(die.blurPx);
  const face = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity });
  const edge = new THREE.MeshStandardMaterial({ color: dark ? '#273043' : '#5b6474', roughness: 0.35, metalness: 0.6, transparent: true, opacity });
  // BoxGeometry material order: +x, -x, +y, -y, +z (face), -z.
  const body = new THREE.Mesh(style.box, [edge, edge, edge, edge, face, edge]);
  const glow = new THREE.Mesh(
    style.plane,
    new THREE.MeshBasicMaterial({ map: style.glow, color: accent, transparent: true, opacity: 0, depthWrite: false, blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending }),
  );
  glow.position.z = -0.6;
  glow.scale.set(1.9, 1.9, 1);
  body.add(glow);
  sharp.colorSpace = THREE.SRGBColorSpace;
  const photo = new THREE.MeshBasicMaterial({ map: sharp, transparent: true, opacity: 0, depthWrite: false });
  const front = new THREE.Mesh(style.plane, photo);
  front.position.z = 0.026;
  front.renderOrder = 1;
  body.add(front);
  const group = new THREE.Group();
  group.add(body);
  const rings = [0, 1].map(() => {
    const ring = new THREE.Mesh(
      style.ring,
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending }),
    );
    group.add(ring);
    return ring;
  });
  const phase = index * 1.7;
  return {
    die,
    group,
    body,
    faceMaterials: [face, edge],
    photo,
    lit: 0,
    echo: -Infinity,
    glow,
    rings,
    aspect: image.height / image.width,
    opacity,
    phase,
    tilt: [0.18 * Math.sin(phase * 2.3), 0.24 * Math.cos(phase * 1.9)],
  };
}

/** Put each die where the flat mosaic had it, at its own depth, at the same on-screen size. */
function layout(nodes: DieNode[], boxW: number, boxH: number) {
  for (const node of nodes) {
    const { die } = node;
    const z = depthForBlur(die.blurPx);
    const visH = 2 * (CAMERA_Z - z) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const visW = visH * (boxW / boxH);
    const cx = die.left !== undefined ? (die.left / 100) * boxW + die.width / 2 : boxW - ((die.right ?? 0) / 100) * boxW - die.width / 2;
    const cy = die.top !== undefined ? (die.top / 100) * boxH + die.width / 2 : boxH - ((die.bottom ?? 0) / 100) * boxH - die.width / 2;
    const width = (die.width / boxW) * visW;
    node.group.position.set((cx / boxW - 0.5) * visW, (0.5 - cy / boxH) * visH, z);
    node.group.userData.baseY = node.group.position.y;
    node.group.userData.width = width;
    node.body.scale.set(width, width * node.aspect, width);
    node.body.rotation.set(node.tilt[0], node.tilt[1], THREE.MathUtils.degToRad(-die.rotateDeg));
  }
}

/** Glow and two expanding rings on one die; 0 ≤ u ≤ 1 through the pulse. */
function drawPulse(node: DieNode, u: number) {
  (node.glow.material as THREE.MeshBasicMaterial).opacity = 0.4 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.6)), 1.5);
  const width = node.group.userData.width as number;
  node.rings.forEach((ring, k) => {
    const v = Math.min(1, Math.max(0, (u - k * 0.22) / (1 - k * 0.22)));
    const r = width * (0.6 + 0.85 * v);
    ring.scale.set(r, r, 1);
    ring.rotation.copy(node.body.rotation);
    (ring.material as THREE.MeshBasicMaterial).opacity = v > 0 && v < 1 ? 0.38 * Math.pow(1 - v, 1.6) : 0;
  });
}

/** The overlay drawn over the canvas: the array's eight marks with their phase hands, and one link per die. */
interface Overlay {
  marks: SVGGElement[];
  hands: SVGLineElement[];
  links: HTMLElement[];
}

/** Where the pointer last asked the beam to go, in px of the hero box. */
interface Steering {
  target: Point | null;
  at: number;
}

const projected = new THREE.Vector3();

/** Centre of a die on the screen, in px of the hero box. */
function onScreen(node: DieNode, camera: THREE.Camera, w: number, h: number): Point {
  node.group.getWorldPosition(projected).project(camera);
  return { x: (projected.x * 0.5 + 0.5) * w, y: (0.5 - projected.y * 0.5) * h };
}

/** The beam: where it points, which phases do it, and how much of it each die gets. */
function createBeam(nodes: DieNode[], runtime: StageRuntime, steering: Steering, overlay: Overlay, dark: boolean) {
  const field = createBeamField(dark);
  const aim: Point = { x: 0, y: 0 };
  const round = nodes.map((_, i) => i).sort((a, b) => (nodes[a].group.position.x as number) - (nodes[b].group.position.x as number));
  let [stop, stopAt] = [round.length - 1, -Infinity];
  let placed = false;

  const update = (t: number, dt: number, w: number, h: number, fade: number) => {
    const { camera } = runtime;
    camera.updateMatrixWorld();
    const wavelength = Math.min(46, Math.max(30, w / 32));
    const centre = { x: w / 2, y: h - ARRAY_UP };
    const elements = elementPositions(centre, wavelength);
    const idle = performance.now() / 1000 - steering.at > IDLE_S;
    if (idle && t - stopAt > DWELL_S) {
      stopAt = t;
      stop = (stop + 1) % (2 * round.length - 2); // there and back
    }
    const next = nodes[round[stop < round.length ? stop : 2 * round.length - 2 - stop]];
    const target = reachable(idle || !steering.target ? onScreen(next, camera, w, h) : steering.target, centre);
    const follow = placed ? 1 - Math.exp(-dt * (idle ? 3.2 : 13)) : 1;
    placed = true;
    aim.x += (target.x - aim.x) * follow;
    aim.y += (target.y - aim.y) * follow;

    const phases = focusPhases(elements, aim, wavelength);
    const middle = (phases[ELEMENTS / 2 - 1] + phases[ELEMENTS / 2]) / 2;
    elements.forEach((e, i) => {
      overlay.marks[i]?.setAttribute('transform', `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)}) scale(${Math.min(1, (wavelength * 0.43) / 17).toFixed(2)})`);
      overlay.hands[i]?.setAttribute('transform', `rotate(${(((phases[i] - middle) * 180) / Math.PI).toFixed(1)})`);
    });
    field.update({ w, h }, runtime.renderer.getPixelRatio(), wavelength, elements, phases, (t * WAVE_RATE) % (2 * Math.PI), fade);

    nodes.forEach((node, i) => {
      const at = onScreen(node, camera, w, h);
      const share = Math.min(1, Math.max(0, (gainAt(at, elements, phases, wavelength) - 0.18) / 0.5));
      const before = node.lit;
      node.lit += (share - node.lit) * (1 - Math.exp(-dt * (share > node.lit ? 9 : 1.1)));
      if (before < 0.6 && node.lit >= 0.6 && t - node.echo > PULSE_S) node.echo = t; // the die answers with an echo
      node.photo.opacity = node.lit * fade;
      drawPulse(node, Math.min(1, (t - node.echo) / PULSE_S));
      const link = overlay.links[i];
      if (!link) return;
      const seen = Math.min(1, Math.max(0, (node.lit - 0.35) / 0.35));
      link.style.transform = `translate(-50%, -50%) translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
      link.style.width = `${node.die.width}px`;
      link.style.height = `${(node.die.width * node.aspect).toFixed(0)}px`;
      link.style.opacity = seen.toFixed(2);
      link.style.pointerEvents = seen > 0.4 ? 'auto' : 'none';
    });
  };
  return { mesh: field.mesh, update };
}

/** Per-frame update: layout on resize, fade-in, pointer parallax, drift, and the beam. */
function createAnimator(nodes: DieNode[], runtime: StageRuntime, pointer: THREE.Vector2, beamOf: () => ReturnType<typeof createBeam>) {
  const canvas = runtime.renderer.domElement;
  const parallax = new THREE.Vector2();
  let size = { w: 0, h: 0 };
  let start = -1;
  let beam: ReturnType<typeof createBeam> | null = null;
  return (t: number, dt: number) => {
    if (canvas.clientWidth !== size.w || canvas.clientHeight !== size.h) {
      size = { w: canvas.clientWidth, h: canvas.clientHeight };
      layout(nodes, size.w, size.h);
    }
    if (!beam) {
      beam = beamOf(); // after the first layout, because its round follows the dies from left to right
    }
    if (start < 0) start = t;
    const fade = Math.min(1, (t - start) / FADE_IN_S);
    parallax.lerp(pointer, 1 - Math.exp(-dt * 2.2));
    runtime.camera.position.set(parallax.x * 1.4, -parallax.y * 0.8, CAMERA_Z);
    runtime.camera.lookAt(0, 0, 0);
    for (const n of nodes) {
      n.group.position.y = (n.group.userData.baseY as number) + 0.14 * Math.sin(t * 0.33 + n.phase);
      n.body.rotation.x = n.tilt[0] + 0.1 * Math.sin(t * 0.27 + n.phase * 1.3);
      n.body.rotation.y = n.tilt[1] + 0.14 * Math.sin(t * 0.21 + n.phase * 0.7);
      for (const m of n.faceMaterials) m.opacity = n.opacity * fade;
    }
    beam.update(t, dt, size.w, size.h, fade);
  };
}

/**
 * The hero's die photos as slabs floating at different depths. They drift and follow the pointer with parallax.
 * Below them stands a row of eight antennas: their beam follows the pointer, or goes round by itself, and a die in
 * the beam lights up, sends back its rings and shows its name, a link to the chip's page. The waves are the exact
 * field of the array (lib/beam); the brightness of the dies and their rings are illustration.
 */
export default function HeroDieField({ onShown }: HeroDieFieldProps) {
  const [runtime, setRuntime] = useState<StageRuntime | null>(null);
  const [themeTick, setThemeTick] = useState(0);
  const onReady = useCallback((rt: StageRuntime | null) => setRuntime(rt), []);
  const shownRef = useRef(onShown);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    shownRef.current = onShown;
  }, [onShown]);

  useEffect(() => subscribeTheme(() => setThemeTick((t) => t + 1)), []);

  useEffect(() => {
    if (!runtime) return;
    const hemi = new THREE.HemisphereLight(0xdde8ff, 0x0b1f3a, 1.2);
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-5, 7, 9);
    runtime.scene.add(hemi, key);
    return () => {
      runtime.scene.remove(hemi, key);
    };
  }, [runtime]);

  useEffect(() => {
    if (!runtime) return;
    let cancelled = false;
    let stopFrame: (() => void) | null = null;
    const p = readPalette();
    const accent = p.dark ? p.marker : p.trace;
    const root = new THREE.Group();
    const textures: THREE.Texture[] = [];
    const style: DieStyle = {
      box: new THREE.BoxGeometry(1, 1, 0.045),
      plane: new THREE.PlaneGeometry(1, 1),
      ring: new THREE.RingGeometry(0.985, 1, 96),
      glow: glowTexture(),
      dark: p.dark,
      accent,
    };
    textures.push(style.glow);
    const pointer = new THREE.Vector2();
    const steering: Steering = { target: null, at: -Infinity };
    const box = overlayRef.current;
    const overlay: Overlay = {
      marks: Array.from(box?.querySelectorAll<SVGGElement>('[data-mark]') ?? []),
      hands: Array.from(box?.querySelectorAll<SVGLineElement>('[data-hand]') ?? []),
      links: Array.from(box?.querySelectorAll<HTMLElement>('[data-die]') ?? []),
    };
    const onPointer = (e: PointerEvent) => {
      pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      const hero = box?.getBoundingClientRect();
      if (!hero || e.clientY > hero.bottom) return;
      steering.target = { x: e.clientX - hero.left, y: e.clientY - hero.top };
      steering.at = performance.now() / 1000;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const loader = new THREE.TextureLoader();
    Promise.all(HERO_DIES.map((d) => loader.loadAsync(imageVariant(HERO_DIE_DIR + d.file, 800))))
      .then((loaded) => {
        textures.push(...loaded);
        if (cancelled) return;
        const faces = HERO_DIES.map((die, i) => blurredTexture(loaded[i], die));
        textures.push(...faces);
        const nodes = HERO_DIES.map((die, i) => buildDie(die, faces[i], loaded[i], i, style));
        nodes.forEach((n) => root.add(n.group));
        runtime.scene.add(root);
        const beamOf = () => {
          const beam = createBeam(nodes, runtime, steering, overlay, p.dark);
          root.add(beam.mesh);
          return beam;
        };
        stopFrame = runtime.onFrame(createAnimator(nodes, runtime, pointer, beamOf));
        // Two frames: one to lay out and draw, one to be sure it reached the screen.
        requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && shownRef.current()));
      })
      .catch((error) => console.error('Hero die field: a die photo failed to load, keeping the flat mosaic.', error));

    return () => {
      cancelled = true;
      stopFrame?.();
      window.removeEventListener('pointermove', onPointer);
      runtime.scene.remove(root);
      disposeObject(root);
      textures.forEach((t) => t.dispose());
      runtime.invalidate();
    };
  }, [runtime, themeTick]);

  return (
    <>
      <ThreeCanvas
        init={{ cameraPosition: [0, 0, CAMERA_Z], target: [0, 0, 0], fov: FOV, orbit: false, requireGpu: true }}
        onReady={onReady}
        label="Chip dies designed by the HIE Lab, lit by the beam of eight antennas"
        className="pointer-events-none"
        fallback={null}
      />
      <div ref={overlayRef} className={`absolute inset-0 transition-opacity duration-1000 ${runtime ? 'opacity-100' : 'opacity-0'}`}>
        <svg className="absolute inset-0 h-full w-full fill-none stroke-eng-blue dark:stroke-uci-gold" strokeWidth={1.4}>
          {Array.from({ length: ELEMENTS }, (_, i) => (
            <g key={i} data-mark="">
              <rect x={-6.5} y={-6.5} width={13} height={13} rx={2} className="fill-white/80 dark:fill-[#0b1a2c]" />
              <line data-hand="" x1={0} y1={0} x2={0} y2={-5} strokeLinecap="round" />
            </g>
          ))}
        </svg>
        {HERO_DIES.map((die) => (
          <Link key={die.file} data-die="" tabIndex={-1} href={`/chip-gallery/${die.file.replace('.png', '')}`} className="absolute left-0 top-0 opacity-0">
            <span className="absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-eng-blue dark:bg-[#060a12]/85 dark:text-white">
              {die.name}
            </span>
          </Link>
        ))}
        <p className="absolute inset-x-0 bottom-4 text-center text-[13px] text-slate-700 dark:text-slate-300">Eight antennas, one beam. Point it at a chip.</p>
      </div>
    </>
  );
}
