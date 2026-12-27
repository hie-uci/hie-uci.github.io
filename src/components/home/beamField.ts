import * as THREE from 'three';
import { ELEMENTS, type Point } from '@/lib/beam';

/** Room for the headline: the waves are dimmed inside this ellipse, given in shares of the hero box. */
const TEXT = { x: 0.5, y: 0.54, rx: 0.33, ry: 0.33 };

const FRAGMENT = `
precision highp float;
uniform vec2 uSize; uniform float uDpr, uK, uTime, uDark, uShow;
uniform vec2 uElements[${ELEMENTS}]; uniform float uPhases[${ELEMENTS}]; uniform vec4 uText;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 e = vec2(0.); float all = 0.;
  for (int i = 0; i < ${ELEMENTS}; i++) {                 // the exact sum of the circular waves
    float r = distance(p, uElements[i]), a = inversesqrt(r + 24.), f = uK * r - uPhases[i];
    e += a * vec2(cos(f), sin(f)); all += a;
  }
  e /= all;
  float power = dot(e, e), crest = pow(max(e.x * cos(uTime) + e.y * sin(uTime), 0.), 2.2);
  float reach = 1. / (1. + distance(p, uElements[${ELEMENTS / 2}]) / 700.);
  vec2 q = (p - uText.xy) / uText.zw;
  float room = 1. - .74 * exp(-dot(q, q));
  float core = smoothstep(.45, 1., power);
  vec3 dark = mix(vec3(.22, .74, .97), vec3(1., .87, .42), core * .75);
  vec3 light = mix(vec3(0., .39, .64), vec3(.80, .55, .02), core * .8);
  float a = (crest * .74 + power * .12) * reach * room * uShow * mix(.62, 1., uDark);
  gl_FragColor = vec4(mix(light, dark, uDark), min(a, 1.));
}`;

export interface BeamField {
  mesh: THREE.Mesh;
  /** elements and phases as in lib/beam; time in radians of the wave. */
  update(size: { w: number; h: number }, dpr: number, wavelength: number, elements: Point[], phases: number[], time: number, show: number): void;
}

/** The waves as one screen-filling triangle behind the dies, whatever the camera does. */
export function createBeamField(dark: boolean): BeamField {
  const uniforms = {
    uSize: { value: new THREE.Vector2(1, 1) },
    uDpr: { value: 1 },
    uK: { value: 1 },
    uTime: { value: 0 },
    uDark: { value: dark ? 1 : 0 },
    uShow: { value: 0 },
    uElements: { value: Array.from({ length: ELEMENTS }, () => new THREE.Vector2()) },
    uPhases: { value: new Float32Array(ELEMENTS) },
    uText: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {
    mesh,
    update({ w, h }, dpr, wavelength, elements, phases, time, show) {
      uniforms.uSize.value.set(w, h);
      uniforms.uDpr.value = dpr;
      uniforms.uK.value = (2 * Math.PI) / wavelength;
      uniforms.uTime.value = time;
      uniforms.uShow.value = show;
      elements.forEach((e, i) => uniforms.uElements.value[i].set(e.x, e.y));
      phases.forEach((p, i) => (uniforms.uPhases.value[i] = p % (2 * Math.PI)));
      uniforms.uText.value.set(TEXT.x * w, TEXT.y * h, TEXT.rx * w, TEXT.ry * h);
    },
  };
}
