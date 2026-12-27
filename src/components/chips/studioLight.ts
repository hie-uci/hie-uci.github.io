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

let painted: Float32Array<ArrayBuffer> | undefined;

/** Brightness from every direction, as rows of RGBA from the floor to the zenith. Worked out once per visit. */
function lightOnce(): Float32Array<ArrayBuffer> {
  if (painted) return painted;
  const data = new Float32Array(WIDTH * HEIGHT * 4);
  const lamps = LAMPS.map(({ towards, colour, power, spread }) => {
    const [x, y, z] = new THREE.Vector3(...towards).normalize().toArray();
    const angle = THREE.MathUtils.degToRad(spread);
    return { x, y, z, light: colour.map((c) => c * power), k: 1 / (2 * angle ** 2), edge: Math.cos(Math.min(Math.PI, 4.5 * angle)) };
  });
  for (let j = 0; j < HEIGHT; j++) {
    const up = ((j + 0.5) / HEIGHT - 0.5) * Math.PI;
    const [rise, flat] = [Math.sin(up), Math.cos(up)];
    // A low band of light, so that upright faces are not black.
    const belt = Math.exp(-(((THREE.MathUtils.radToDeg(up) - 9) / 10) ** 2));
    for (let i = 0; i < WIDTH; i++) {
      const around = ((i + 0.5) / WIDTH - 0.5) * 2 * Math.PI;
      const band = belt * (0.42 + 0.3 * Math.cos(around * 2 - 0.7));
      let [r, g, b] = up > 0 ? [0.035 + band * 0.9, 0.05 + band * 0.95, 0.085 + band * 1.1] : [0.02 + band * 0.5, 0.03 + band * 0.55, 0.05 + band * 0.7];
      const [x, z] = [flat * Math.cos(around), flat * Math.sin(around)];
      for (const lamp of lamps) {
        const facing = x * lamp.x + rise * lamp.y + z * lamp.z;
        if (facing < lamp.edge) continue; // too far from the lamp to add anything
        const glow = Math.exp(-lamp.k * Math.acos(Math.min(1, facing)) ** 2);
        r += lamp.light[0] * glow;
        g += lamp.light[1] * glow;
        b += lamp.light[2] * glow;
      }
      const at = (j * WIDTH + i) * 4;
      data[at] = r;
      data[at + 1] = g;
      data[at + 2] = b;
      data[at + 3] = 1;
    }
  }
  return (painted = data);
}

/** The studio as an environment map for physically based materials. The caller disposes of it. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const data = lightOnce();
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
