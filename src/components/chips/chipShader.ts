import * as THREE from 'three';

/** What all materials of a chip share. */
export interface ChipLight {
  /** Contact shadows seen from above, in die coordinates. */
  uAo: { value: THREE.Texture | null };
  /** Width and depth of the die. */
  uDie: { value: THREE.Vector2 };
  /** The light on the die before it moved and where it moves to, in die coordinates (lib/focusLight.ts), and how far it has got. */
  uWas: { value: THREE.Texture | null };
  uIs: { value: THREE.Texture | null };
  uBlend: { value: number };
  /** The metal as the polished top mirrors it, and the size of the canvas in device pixels. */
  uMirror: { value: THREE.Texture | null };
  uCanvas: { value: THREE.Vector2 };
  /** -1 while the mirrored metal is drawn, else 1. */
  uFlip: { value: number };
  /** Turns light into picture values: a table of 32 x 32 x 32. */
  uLook: { value: THREE.Data3DTexture | null };
}

export function chipLight(): ChipLight {
  return {
    uAo: { value: null }, uDie: { value: new THREE.Vector2(1, 1) }, uWas: { value: null }, uIs: { value: null }, uBlend: { value: 1 },
    uMirror: { value: null }, uCanvas: { value: new THREE.Vector2(1, 1) }, uFlip: { value: 1 }, uLook: { value: null },
  };
}

const COMMON = /* glsl */ `
#include <common>
varying vec3 vDie;
uniform sampler2D uAo, uMirror, uWas, uIs;
uniform highp sampler3D uLook;
uniform vec2 uDie, uCanvas;
uniform float uBlend, uFlip;

/** The light on a point of the die: full on the chosen part, dusk around it. */
float lightOn(vec2 p) { vec2 at = p / uDie + 0.5; return mix(texture2D(uWas, at).r, texture2D(uIs, at).r, uBlend); }
float shadeAt(vec2 p) { return texture2D(uAo, vec2(p.x / uDie.x + 0.5, 0.5 - p.y / uDie.y)).r; }

/** Light to picture values, as the path-traced pictures are developed. */
vec3 look(vec3 c) {
  vec3 v = texture(uLook, clamp((log2(max(c, 0.0) + 0.0009765625) + 10.0) / 15.0, 0.0, 1.0) * 0.96875 + 0.015625).rgb;
  return mix(v / 12.92, pow((v + 0.055) / 1.055, vec3(2.4)), step(0.04045, v));
}
`;

/** Walls are darker near the ground, tops where something higher stands beside them. */
const METAL_SHADE = /* glsl */ `
vec3 facing = inverseTransformDirection(normal, viewMatrix) * vec3(1.0, uFlip, 1.0);
float wall = 1.0 - smoothstep(0.35, 0.8, abs(facing.y));
float shade = mix(mix(1.0, shadeAt(vDie.xz), 0.4), mix(1.0, shadeAt(vDie.xz + facing.xz * 0.05), 0.75 - 0.4 * clamp(vDie.y / 0.35, 0.0, 1.0)), wall);
vec3 hue = diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 1e-3);
reflectedLight.indirectSpecular *= shade * mix(vec3(1.0), hue, 0.4 * wall); // walls mostly see other metal
reflectedLight.indirectDiffuse *= shade;
`;

/** The polished top: a fine lattice of filling metal under clear oxide, cooler at a low angle. */
const POLISH_COLOUR = /* glsl */ `
vec3 toEye = normalize(cameraPosition - vDie);
vec2 grid = vec2(vDie.x / 0.046, -vDie.z / 0.036), row = vec2(floor(grid.y), 0.0);
grid.x += 0.5 * mod(row.x, 2.0);
vec2 inTile = fract(grid) * vec2(0.046, 0.036), rim = min(inTile, vec2(0.046, 0.036) - inTile);
float fine = max(fwidth(vDie.x), fwidth(vDie.z)), joint = 1.0 - smoothstep(0.006 - fine, 0.006 + fine, min(rim.x, rim.y));
joint = mix(joint, 0.55, smoothstep(0.012, 0.03, fine)) * TILES;
vec3 deep = diffuseColor.rgb;
diffuseColor.rgb = mix(deep * mix(0.96, 0.58, joint), deep * 0.35 + vec3(0.010, 0.026, 0.075), 1.0 - clamp(toEye.y, 0.0, 1.0));
`;

const POLISH_SHADE = /* glsl */ `
float shade = mix(1.0, shadeAt(vDie.xz), 0.9);
vec4 mirrored = texture2D(uMirror, gl_FragCoord.xy / uCanvas);
float grazing = pow(1.0 - clamp(toEye.y, 0.0, 1.0), 5.0);
vec3 polish = diffuseColor.rgb + (1.0 - diffuseColor.rgb) * grazing;
shade *= 1.0 - 0.55 * smoothstep(0.72, 0.86, toEye.y); // the lamp overhead is wider in the prefiltered studio than it is
reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * (1.0 - mirrored.a) * shade + mirrored.rgb * polish;
reflectedLight.indirectDiffuse *= shade;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect = clearcoatSpecularIndirect * (1.0 - mirrored.a) * shade + mirrored.rgb * 0.06;
#endif
`;

/** Light that comes from below has first met the polished top; without the studio being mirrored there, walls of metal would be black. */
const ENVIRONMENT = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replaceAll('envMapRotation * worldNormal', 'envMapRotation * (worldNormal * vec3(1.0, uFlip, 1.0))')
  .replace(
    'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
    `vec3 way = reflectVec * vec3(1.0, uFlip, 1.0);
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * vec3(way.x, abs(way.y), way.z), roughness );
			envMapColor.rgb *= mix(BOUNCE, vec3(1.0), smoothstep(-0.08, 0.08, way.y));`,
  );
if (!ENVIRONMENT.includes('BOUNCE')) throw new Error('chipShader: three.js has changed envmap_physical_pars_fragment; adapt the patch.');

/** `clear` is the polished top where no filling metal lies. */
type Kind = 'metal' | 'polish' | 'clear' | 'plain' | 'floor';

/** The die keeps the light off the table around it. */
const FLOOR_SHADE = /* glsl */ `
vec2 off = max(abs(vDie.xz) - 0.5 * uDie, 0.0);
reflectedLight.indirectSpecular *= 1.7 * (1.0 - 0.85 * exp(-length(off) / 0.8));
`;
const SHADE: Record<Kind, string> = { metal: METAL_SHADE, polish: POLISH_SHADE, clear: POLISH_SHADE, plain: '', floor: FLOOR_SHADE };

/** Gives a material the chip's light. Its geometry has to be in scene units with the die in the middle. */
export function dress<M extends THREE.MeshStandardMaterial>(material: M, light: ChipLight, kind: Kind): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDie;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDie = position;');
    const dim = kind === 'plain' || kind === 'floor' ? '' : '\ndiffuseColor.rgb *= lightOn(vDie.xz);';
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#define BOUNCE ${kind === 'metal' ? 'vec3(0.42, 0.36, 0.40)' : 'vec3(0.05)'}\n#define TILES ${kind === 'clear' ? '0.0' : '1.0'}\n${COMMON}`)
      .replace('#include <envmap_physical_pars_fragment>', ENVIRONMENT)
      .replace('#include <color_fragment>', `#include <color_fragment>${kind === 'polish' || kind === 'clear' ? POLISH_COLOUR : ''}${dim}`)
      .replace('#include <aomap_fragment>', SHADE[kind])
      .replace('#include <tonemapping_fragment>', 'if (uFlip > 0.0) gl_FragColor.rgb = look(gl_FragColor.rgb);');
  };
  material.customProgramCacheKey = () => `chip-${kind}`;
  return material;
}
