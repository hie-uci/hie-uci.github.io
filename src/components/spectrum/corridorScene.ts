import * as THREE from 'three';
import atmosphere from '@/data/atmosphere.json';
import { bandText, type SpectrumWork } from '@/data/spectrumWorks';
import { axisOf, bandCentre } from '@/lib/spectrum';
import { imageVariant } from '@/lib/imageLoader';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';

/** Length of the axis in scene units, 1 GHz at x = 0. */
const LENGTH = 84;
const SLAB_HEIGHT = 2.7;
const SLAB_Y = 3.15;
const BLUE = new THREE.Color('#3aa8f5');
const GOLD = new THREE.Color('#ffd200');
const INK = '#020409';

const xOf = (ghz: number) => axisOf(ghz) * LENGTH;
/** Height of the landscape for log10(dB/km): the floor is 0.001 dB/km, the 557 GHz line stands PEAK high. */
const PEAK = 6.6;
const heightOf = (log: number) => Math.max(0, (log + 3) / 7.23) * PEAK;

/** Lines glow near the frequency in focus and turn from blue to gold as absorption rises. */
const lineMaterial = (fade: number) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { focus: { value: 0 }, fade: { value: fade }, low: { value: BLUE }, high: { value: GOLD } },
    vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float focus; uniform float fade; uniform vec3 low; uniform vec3 high; varying vec3 p;
      void main() {
        float near = exp(-pow((p.x - focus) / 9.0, 2.0));
        vec3 c = mix(low, high, smoothstep(2.6, 6.2, p.y));
        gl_FragColor = vec4(c, fade * (0.42 + 0.58 * near));
      }`,
  });

/** One curtain per kilometre of altitude, each hiding what is behind it: thin air at 15 km in front, sea level, which absorbs most, at the back. */
function makeLandscape(): { group: THREE.Group; lines: THREE.ShaderMaterial[] } {
  const group = new THREE.Group();
  const lines: THREE.ShaderMaterial[] = [];
  const xs = atmosphere.ghz.map(xOf);
  const fill = new THREE.MeshBasicMaterial({ color: INK });
  atmosphere.logDbPerKm.forEach((row, km) => {
    const z = -3 - (15 - km) * 1.05;
    const top: number[] = [];
    const wall: number[] = [];
    const index: number[] = [];
    row.forEach((v, i) => {
      const y = heightOf(v / 100);
      top.push(xs[i], y, z);
      wall.push(xs[i], y, z - 0.01, xs[i], -2, z - 0.01);
      if (i > 0) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const curtain = new THREE.BufferGeometry();
    curtain.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
    curtain.setIndex(index);
    const crest = new THREE.BufferGeometry();
    crest.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
    const material = lineMaterial(1 - km * 0.02);
    lines.push(material);
    group.add(new THREE.Mesh(curtain, fill), new THREE.Line(crest, material));
  });
  return { group, lines };
}

function makeText(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Spectrum corridor: no 2D canvas for the axis labels.');
  ctx.font = '500 34px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText(text, 128, 34);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

/** The frequency axis on the floor: a rule with ticks at 1, 2, 3 ... 9 of each decade. */
function makeAxis(): THREE.Group {
  const group = new THREE.Group();
  const points: number[] = [0, 0, 0, LENGTH, 0, 0];
  for (const decade of [1, 10, 100]) {
    for (let k = 1; k <= 9; k++) {
      const x = xOf(decade * k);
      points.push(x, 0, 0, x, 0, k === 1 ? 0.7 : k === 2 || k === 5 ? 0.5 : 0.28);
      if (k === 1 || k === 2 || k === 5) {
        const label = makeText(`${decade * k} GHz`);
        label.position.set(x, -0.28, 0.95);
        group.add(label);
      }
    }
  }
  const last = makeText('1 THz');
  last.position.set(LENGTH, -0.28, 0.95);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  group.add(last, new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#4a6685' })));
  return group;
}

interface Stand {
  slab: THREE.Mesh;
  face: THREE.MeshBasicMaterial;
  edge: THREE.MeshBasicMaterial;
  bars: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[];
  stem: THREE.Line;
  sharp: boolean;
  image?: string;
  x: number;
}

const CARD = { width: 720, height: 460 };

/** The face of a work that has no die photo: its band and name on a dark plate. */
function makeCard(work: SpectrumWork): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, CARD);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Spectrum corridor: no 2D canvas for a work card.');
  ctx.fillStyle = '#0a1a2e';
  ctx.fillRect(0, 0, CARD.width, CARD.height);
  ctx.strokeStyle = '#2c4a69';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, CARD.width - 40, CARD.height - 40);
  ctx.fillStyle = '#ffd200';
  ctx.font = '600 58px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(bandText(work.bands), 56, 122);
  ctx.fillStyle = '#e6eef7';
  ctx.font = '600 46px system-ui, -apple-system, sans-serif';
  let line = '';
  let y = 214;
  for (const word of work.name.split(' ')) {
    if (ctx.measureText(`${line} ${word}`).width > CARD.width - 112) {
      ctx.fillText(line, 56, y);
      line = word;
      y += 60;
    } else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, 56, y);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A work: its band as a bar on the axis, a stem, and a slab with the die photo or a card. */
function makeStand(work: SpectrumWork, group: THREE.Group): Stand {
  const bars = work.bands.map(([lo, hi]) => {
    const [a, b] = [xOf(Math.max(1, lo)), xOf(hi)];
    const width = Math.max(0.12, b - a);
    const material = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.16), material);
    bar.position.set((a + b) / 2, 0.035, 0);
    group.add(bar);
    return bar;
  });
  const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineBasicMaterial({ color: GOLD, transparent: true }));
  group.add(stem);
  const x = xOf(bandCentre(work.bands[0]));
  const { image, width, height } = work.chip ?? { image: undefined, width: CARD.width, height: CARD.height };
  const face = new THREE.MeshBasicMaterial(image ? { color: '#0b1220', transparent: true } : { map: makeCard(work), transparent: true });
  const edge = new THREE.MeshBasicMaterial({ color: '#8ea6c0', transparent: true });
  const slab = new THREE.Mesh(new THREE.BoxGeometry((SLAB_HEIGHT * width) / height, SLAB_HEIGHT, 0.07), [edge, edge, edge, edge, face, edge]);
  group.add(slab);
  return { slab, face, edge, bars, stem, sharp: !image, image, x };
}

/**
 * The corridor: works stand along the axis like records in a rack. `show(u)` puts the camera at position
 * `u` between works (2.5 is halfway from the third to the fourth) and faces the nearest one to the viewer.
 */
export class CorridorScene {
  private readonly root = new THREE.Group();
  private readonly stands: Stand[];
  private readonly lines: THREE.ShaderMaterial[];
  private readonly loader = new THREE.TextureLoader();
  private readonly textures = new Set<THREE.Texture>();
  private disposed = false;

  constructor(
    private readonly runtime: StageRuntime,
    works: SpectrumWork[],
  ) {
    const { group, lines } = makeLandscape();
    this.lines = lines;
    this.root.add(group, makeAxis());
    this.stands = works.map((w) => makeStand(w, this.root));
    runtime.scene.add(this.root);
    runtime.scene.fog = new THREE.Fog(INK, 15, 42);
    this.stands.forEach((s) => this.load(s, 320));
  }

  private load(stand: Stand, width: 320 | 800): void {
    if (!stand.image) return;
    const { face } = stand;
    this.loader.load(
      imageVariant(stand.image, width),
      (texture) => {
        if (this.disposed) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        this.textures.add(texture);
        face.map = texture;
        face.needsUpdate = true;
        this.runtime.invalidate();
      },
      undefined,
      () => console.error(`Spectrum corridor: could not load ${stand.image}.`),
    );
  }

  /** Scene x of position u: straight between neighbouring works. */
  private xAt(u: number): number {
    const i = Math.min(this.stands.length - 2, Math.max(0, Math.floor(u)));
    return this.stands[i].x + (this.stands[i + 1].x - this.stands[i].x) * (u - i);
  }

  show(u: number): void {
    const { camera } = this.runtime;
    const x = this.xAt(u);
    const narrow = camera.aspect < 0.9;
    camera.position.set(x, 5.2, narrow ? 19.5 : 14);
    camera.lookAt(x, narrow ? 2.9 : 2.55, -4);
    for (const line of this.lines) line.uniforms.focus.value = x;

    this.stands.forEach((s, i) => {
      const d = i - u;
      const side = Math.sign(d);
      const turn = Math.min(1, Math.abs(d));
      const eased = turn * turn * (3 - 2 * turn);
      const alpha = THREE.MathUtils.clamp(4.6 - Math.abs(d), 0, 1);
      const near = 1 - eased;
      for (const bar of s.bars) {
        bar.material.color.copy(BLUE).lerp(GOLD, near);
        bar.material.opacity = 0.4 + 0.6 * near;
        bar.position.y = 0.035 + 0.05 * near; // the band in focus lies on top of those it overlaps
        bar.renderOrder = Math.round(10 * near);
      }
      (s.stem.material as THREE.LineBasicMaterial).opacity = 0.75 * near;
      s.stem.visible = near > 0.01;
      s.stem.position.set(s.x, 0.05, 0);
      s.stem.scale.y = SLAB_Y - SLAB_HEIGHT / 2;
      s.slab.visible = alpha > 0;
      if (!s.slab.visible) return;
      s.slab.position.set(x + (s.x - x) * near + side * (eased * 3.5 + Math.max(0, Math.abs(d) - 1) * 1.35), SLAB_Y - 0.25 * eased, 0.6 - 2.1 * eased);
      s.slab.rotation.y = -side * eased * 1.08;
      s.slab.renderOrder = 100 - Math.round(Math.abs(d) * 10);
      // Dimmed, not see-through: neighbours overlap, and photos showing through each other are a muddle.
      const light = 1 - 0.62 * eased - 0.05 * Math.max(0, Math.abs(d) - 1);
      s.face.color.setScalar(s.face.map ? light : 0.06);
      s.edge.color.set('#8ea6c0').multiplyScalar(light);
      s.face.opacity = s.edge.opacity = alpha;
      if (!s.sharp && Math.abs(d) < 1.6) {
        s.sharp = true;
        this.load(s, 800);
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    this.runtime.scene.remove(this.root);
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const m of [mesh.material].flat()) {
        (m as THREE.SpriteMaterial | undefined)?.map?.dispose();
        m?.dispose();
      }
    });
    this.textures.forEach((t) => t.dispose());
  }
}
