import * as THREE from 'three';

/** Four angles in degrees: dark up to the first, full between the second and the third, dark again from the fourth. */
type Slope = [number, number, number, number];

interface Lamp {
  name: string;
  /** To the right of straight ahead, as the camera looks. */
  azimuth: Slope;
  elevation: Slope;
  colour: [number, number, number];
  power: number;
}

/**
 * The studio: soft lamps in the dark, placed as the camera sees them, so that the light keeps its shape while the camera goes
 * round. The path-traced pictures use the same list (films/closeup.py).
 */
export const STUDIO: { dusk: [number, number, number]; lamps: Lamp[] } = {
  dusk: [0.003, 0.0045, 0.008],
  lamps: [
    // Low and broad behind the chip: its polished top mirrors it, bright at the far side and dark at the near side.
    { name: 'sheen', azimuth: [-58, -20, 12, 50], elevation: [20, 28, 32, 56], colour: [0.46, 0.64, 1], power: 1.25 },
    // Above what the top mirrors: only the metal picks it up.
    { name: 'key', azimuth: [-66, -30, 0, 36], elevation: [58, 66, 74, 88], colour: [1, 0.87, 0.72], power: 7.5 },
    { name: 'warm wing', azimuth: [-152, -112, -86, -58], elevation: [8, 22, 38, 60], colour: [1, 0.78, 0.52], power: 6 },
    { name: 'cool wing', azimuth: [56, 80, 112, 152], elevation: [6, 20, 38, 64], colour: [0.5, 0.76, 1], power: 7 },
    { name: 'hairline', azimuth: [-34, -6, 60, 92], elevation: [41, 43.5, 45, 47.5], colour: [1, 0.96, 0.9], power: 12 },
  ],
};

const [WIDTH, HEIGHT] = [512, 256];
let painted: Float32Array<ArrayBuffer> | undefined;

function slope(at: number, [a, b, c, d]: Slope): number {
  const up = Math.min(1, Math.max(0, (at - a) / (b - a)));
  const down = Math.min(1, Math.max(0, (d - at) / (d - c)));
  return up * up * (3 - 2 * up) * down * down * (3 - 2 * down);
}

/** Brightness from every direction, as rows of RGBA from the floor to the zenith; straight ahead is in the middle. Worked out once per visit. */
function paint(): Float32Array<ArrayBuffer> {
  if (painted) return painted;
  const data = new Float32Array(WIDTH * HEIGHT * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...STUDIO.dusk, 1], i);
  for (const { azimuth, elevation, colour, power } of STUDIO.lamps) {
    const across = Float32Array.from({ length: WIDTH }, (_, i) => slope(((i + 0.5) / WIDTH) * 360 - 180, azimuth));
    for (let j = 0; j < HEIGHT; j++) {
      const level = power * slope(((j + 0.5) / HEIGHT) * 180 - 90, elevation);
      if (level === 0) continue;
      for (let i = 0; i < WIDTH; i++) for (let c = 0; c < 3; c++) data[(j * WIDTH + i) * 4 + c] += level * across[i] * colour[c];
    }
  }
  return (painted = data);
}

/** The studio as an environment map for physically based materials. The caller disposes of it. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const map = new THREE.DataTexture(paint(), WIDTH, HEIGHT, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromEquirectangular(map);
  map.dispose();
  generator.dispose();
  return texture;
}

/** Turns the studio so that "straight ahead" lies where a camera at this angle round the chip (in radians) looks. */
export function faceStudio(scene: THREE.Scene, turn: number) {
  scene.environmentRotation.set(0, -Math.atan2(-Math.cos(turn), -Math.sin(turn)), 0);
}
