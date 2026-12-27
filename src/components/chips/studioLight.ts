import * as THREE from 'three';

interface Lamp {
  towards: [number, number, number];
  colour: [number, number, number];
  power: number;
  /** Width of the lamp in degrees. */
  spread: number;
}

/**
 * What the metal mirrors: a dark studio with soft lamps that are bright in the middle and fade out. A flat line then
 * shows a gradient, and highlights travel over it while the chip turns.
 */
const LAMPS: Lamp[] = [
  { towards: [0.5, 0.5, -0.71], colour: [1, 0.92, 0.8], power: 2.6, spread: 6.5 },
  { towards: [0.42, 0.66, -0.62], colour: [0.8, 0.9, 1], power: 0.42, spread: 24 },
  { towards: [-0.78, 0.52, -0.34], colour: [1, 1, 1], power: 2, spread: 9 },
  { towards: [0.82, 0.44, 0.38], colour: [0.7, 0.87, 1], power: 1.7, spread: 10 },
  { towards: [-0.5, 0.5, 0.7], colour: [1, 0.86, 0.64], power: 1.5, spread: 10 },
  { towards: [0.1, 0.99, 0.1], colour: [1, 1, 1], power: 0.7, spread: 15 },
];
const [WIDTH, HEIGHT] = [512, 256];

/** The studio as an environment map for physically based materials. The caller disposes of it. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const data = new Float32Array(WIDTH * HEIGHT * 4);
  const lamps = LAMPS.map((l) => ({ ...l, to: new THREE.Vector3(...l.towards).normalize(), k: 1 / (2 * THREE.MathUtils.degToRad(l.spread) ** 2) }));
  const ray = new THREE.Vector3();
  for (let j = 0; j < HEIGHT; j++) {
    for (let i = 0; i < WIDTH; i++) {
      const up = ((j + 0.5) / HEIGHT - 0.5) * Math.PI;
      const around = ((i + 0.5) / WIDTH - 0.5) * 2 * Math.PI;
      ray.set(Math.cos(up) * Math.cos(around), Math.sin(up), Math.cos(up) * Math.sin(around));
      // A low band of light, so that upright faces are not black.
      const band = Math.exp(-(((THREE.MathUtils.radToDeg(up) - 9) / 10) ** 2)) * (0.42 + 0.3 * Math.cos(around * 2 - 0.7));
      const light = up > 0 ? [0.035 + band * 0.9, 0.05 + band * 0.95, 0.085 + band * 1.1] : [0.02 + band * 0.5, 0.03 + band * 0.55, 0.05 + band * 0.7];
      for (const { to, k, power, colour } of lamps) {
        const off = ray.angleTo(to);
        colour.forEach((c, n) => (light[n] += power * Math.exp(-off * off * k) * c));
      }
      data.set([...light, 1], (j * WIDTH + i) * 4);
    }
  }
  const map = new THREE.DataTexture(data, WIDTH, HEIGHT, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromEquirectangular(map);
  map.dispose();
  generator.dispose();
  return texture;
}
