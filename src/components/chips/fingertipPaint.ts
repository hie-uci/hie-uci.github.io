/** What the fingertip is made of, drawn with WebGL 2. Lengths are CSS pixels from the top left corner of the canvas. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Rgba = readonly [number, number, number, number];

export interface Texture {
  id: WebGLTexture;
  w: number;
  h: number;
}

/** Room around a die for its shadow. */
const PAD = 18;
/** Room around a word for its dark outline. */
const HALO = 4;

const VERTEX = `#version 300 es
uniform vec2 uCanvas;
uniform vec4 uBox;
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * uBox.zw;
  vec2 p = (uBox.xy + vAt) / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
uniform float uDpr;
in vec2 vAt;
out vec4 colour;
`;

/**
 * The skin's glow and the ridges. The print's alpha is a soft field whose 0.5 line is the ridges' edge, which keeps the edge clean
 * at any distance; its colour says how much ink there is.
 */
const FINGER = `${HEAD}
uniform vec2 uFocus;
uniform vec3 uEye;
uniform float uNear;
uniform sampler2D uPrint;

vec2 print(vec2 uv) {
  vec2 size = vec2(textureSize(uPrint, 0)), at = uv * size - 0.5, i = floor(at), f = at - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 + f * f * (3.0 * f - 6.0)) / 6.0, w3 = f * f * f / 6.0;
  vec2 g0 = w0 + w1, g1 = 1.0 - g0, a = (i - 0.5 + w1 / g0) / size, b = (i + 1.5 + w3 / g1) / size;
  return g0.y * (g0.x * texture(uPrint, a).ra + g1.x * texture(uPrint, vec2(b.x, a.y)).ra)
       + g1.y * (g0.x * texture(uPrint, vec2(a.x, b.y)).ra + g1.x * texture(uPrint, b).ra);
}

void main() {
  vec2 mm = uEye.xy + (vAt - uFocus) * uEye.z;
  vec2 p = (mm - vec2(0.0, 0.2)) / vec2(9.1, 12.0) + vec2(0.25, 0.3), lean = vec2(0.25, 0.3);
  float a = dot(lean, lean) - 0.81, b = dot(p, lean) + 0.09, c = dot(p, p) - 0.01;
  float t = clamp((b - sqrt(max(0.0, b * b - a * c))) / a, 0.0, 1.0);
  vec4 lit = vec4(vec3(38, 92, 140) / 255.0, 0.42 - 0.3 * uNear), dim = vec4(vec3(16, 44, 78) / 255.0, 0.34 - 0.24 * uNear), gone = vec4(vec3(6, 10, 18) / 255.0, 0.0);
  vec4 skin = t < 0.8 ? mix(lit, dim, t / 0.8) : mix(dim, gone, (t - 0.8) / 0.2);
  vec3 rgb = mix(gone.rgb, skin.rgb, skin.a);
  vec2 inked = print(mm / vec2(18.5, 24.0) + 0.5);
  float f = inked.y, e = max(0.7 * fwidth(f), 0.02 + 0.16 * uNear);
  float ink = smoothstep(0.5 - e, 0.5 + e, f) * min(1.0, inked.x / max(f, 0.2)) * mix(1.0, 0.7 + 0.3 * smoothstep(0.5, 0.9, f), uNear) * (0.62 - 0.36 * uNear);
  rgb = mix(rgb, vec3(79, 159, 214) / 255.0, ink);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  colour = vec4(rgb + grain / 255.0, 1.0);
}`;

/** A die photo with a thin edge and a blurred shadow. Enlarged photos are resampled with Catmull-Rom, small ones from mipmaps. */
const DIE = `${HEAD}
uniform vec2 uSize;
uniform vec2 uCrop;
uniform vec4 uEdge;
uniform float uLine;
uniform sampler2D uPhoto;

vec3 enlarged(vec2 uv, vec2 size) {
  vec2 at = uv * size, c = floor(at - 0.5) + 0.5, f = at - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (1.5 * f - 2.5), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (0.5 * f - 0.5);
  vec2 w = w1 + w2, a = (c - 1.0) / size, m = (c + w2 / w) / size, z = (c + 2.0) / size;
  return w0.y * (w0.x * textureLod(uPhoto, a, 0.0).rgb + w.x * textureLod(uPhoto, vec2(m.x, a.y), 0.0).rgb + w3.x * textureLod(uPhoto, vec2(z.x, a.y), 0.0).rgb)
       + w.y * (w0.x * textureLod(uPhoto, vec2(a.x, m.y), 0.0).rgb + w.x * textureLod(uPhoto, m, 0.0).rgb + w3.x * textureLod(uPhoto, vec2(z.x, m.y), 0.0).rgb)
       + w3.y * (w0.x * textureLod(uPhoto, vec2(a.x, z.y), 0.0).rgb + w.x * textureLod(uPhoto, vec2(m.x, z.y), 0.0).rgb + w3.x * textureLod(uPhoto, z, 0.0).rgb);
}
vec2 past(vec2 v) { return 1.0 / (1.0 + exp(-0.34 * v)); }

void main() {
  vec2 p = vAt - ${PAD}.0, q = abs(p - 0.5 * uSize) - 0.5 * uSize, size = vec2(textureSize(uPhoto, 0));
  vec2 uv = vec2(uCrop.x + p.x / uSize.x * uCrop.y, p.y / uSize.y), low = p - vec2(0.0, 3.0), shade = past(low) - past(low - uSize);
  float d = max(q.x, q.y), grain = length(fwidth(uv) * size);
  vec3 photo = mix(enlarged(uv, size), texture(uPhoto, uv).rgb, smoothstep(0.8, 1.6, grain));
  colour = vec4(0.0, 0.0, 0.0, 0.75 * shade.x * shade.y);
  colour = mix(colour, vec4(clamp(photo, 0.0, 1.0), 1.0), clamp(0.5 - d * uDpr, 0.0, 1.0));
  colour = mix(colour, vec4(uEdge.rgb, 1.0), uEdge.a * clamp((0.5 * uLine - abs(d - 0.5)) * uDpr + 0.5, 0.0, 1.0));
}`;

/** A frame, dashed on request; without a line width it is filled. */
const FRAME = `${HEAD}
uniform vec2 uSize;
uniform vec4 uTint;
uniform float uLine;
uniform float uDash;
void main() {
  vec2 p = vAt - 2.0, q = abs(p - 0.5 * uSize) - 0.5 * uSize;
  float d = max(q.x, q.y), on = uLine > 0.0 ? 0.5 * uLine - abs(d) : -d;
  float gap = uDash > 0.0 ? step(mod(q.x > q.y ? p.y : p.x, 2.0 * uDash), uDash) : 1.0;
  float a = uTint.a * gap * clamp(on * uDpr + 0.5, 0.0, 1.0);
  colour = vec4(uTint.rgb * a, a);
}`;

const WORD = `${HEAD}
uniform vec2 uSize;
uniform vec4 uTint;
uniform sampler2D uWord;
void main() { colour = texture(uWord, vAt / uSize) * vec4(uTint.rgb, 1.0) * uTint.a; }`;

type Uniform = number | readonly number[];

interface Tool {
  draw(box: Box, uniforms: Record<string, Uniform>, texture?: Texture): void;
  free(): void;
}

/** Compiles a fragment shader and returns the one thing to do with it: draw a box. */
function drawer(gl: WebGL2RenderingContext, fragment: string): Tool {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error('Fingertip: the WebGL context is gone.');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const why = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join(' ');
    throw new Error(`Fingertip: a shader does not link. ${gl.getProgramInfoLog(program)} ${why}`);
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, value: Uniform) => {
    let place = places.get(name);
    if (place === undefined) places.set(name, (place = gl.getUniformLocation(program, name)));
    if (typeof value === 'number') gl.uniform1f(place, value);
    else if (value.length === 2) gl.uniform2fv(place, value as number[]);
    else if (value.length === 3) gl.uniform3fv(place, value as number[]);
    else gl.uniform4fv(place, value as number[]);
  };
  const draw: Tool['draw'] = (box, uniforms, texture) => {
    gl.useProgram(program);
    if (texture) gl.bindTexture(gl.TEXTURE_2D, texture.id);
    set('uBox', [box.x, box.y, box.w, box.h]);
    for (const name in uniforms) set(name, uniforms[name]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return { draw, free: () => gl.deleteProgram(program) };
}

/** The canvas's drawing tools, or null where the browser has no graphics hardware for them. */
export class FingertipPainter {
  static on(canvas: HTMLCanvasElement): FingertipPainter | null {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
    return gl && !gl.isContextLost() ? new FingertipPainter(gl) : null;
  }

  private readonly tools: Record<'finger' | 'die' | 'frame' | 'word', Tool>;
  private readonly words = new Map<string, Texture>();
  private readonly textures: WebGLTexture[] = [];
  private canvas: readonly [number, number] = [1, 1];
  private dpr = 1;

  private constructor(private readonly gl: WebGL2RenderingContext) {
    this.tools = { finger: drawer(gl, FINGER), die: drawer(gl, DIE), frame: drawer(gl, FRAME), word: drawer(gl, WORD) };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  resize(w: number, h: number, dpr: number) {
    if (dpr !== this.dpr) this.forgetWords();
    this.canvas = [w, h];
    this.dpr = dpr;
    this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
  }

  /** Hands a picture to the graphics chip, with smaller copies of it for small sizes. */
  picture(source: ImageBitmap): Texture {
    const texture = this.upload(source, true);
    this.textures.push(texture.id);
    return texture;
  }

  private upload(source: ImageBitmap | HTMLCanvasElement, smaller: boolean): Texture {
    const { gl } = this;
    const id = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smaller ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (smaller) gl.generateMipmap(gl.TEXTURE_2D);
    return { id, w: source.width, h: source.height };
  }

  /** The print over the whole canvas. `eye`: the millimetres at `focus`, and millimetres per pixel. `near`: 0 for the whole finger, 1 close up. */
  finger(print: Texture, focus: readonly [number, number], eye: readonly [number, number, number], near: number) {
    const [w, h] = this.canvas;
    this.tools.finger.draw({ x: 0, y: 0, w, h }, { uCanvas: this.canvas, uDpr: this.dpr, uFocus: focus, uEye: eye, uNear: near }, print);
  }

  die(photo: Texture, { x, y, w, h }: Box, cut: number, edge: Rgba, line: number) {
    const box = { x: x - PAD, y: y - PAD, w: w + 2 * PAD, h: h + 2 * PAD };
    this.tools.die.draw(box, { uCanvas: this.canvas, uDpr: this.dpr, uSize: [w, h], uCrop: [cut, 1 - 2 * cut], uEdge: edge, uLine: line }, photo);
  }

  /** `line` 0 fills the box; `dash` 0 draws a full line. */
  frame({ x, y, w, h }: Box, tint: Rgba, line: number, dash = 0) {
    this.tools.frame.draw({ x: x - 2, y: y - 2, w: w + 4, h: h + 4 }, { uCanvas: this.canvas, uDpr: this.dpr, uSize: [w, h], uTint: tint, uLine: line, uDash: dash });
  }

  /** A line of text, centred on `x`, its top at `y`. `crisp` puts it on whole pixels, for a picture at rest. */
  word(text: string, size: number, x: number, y: number, tint: Rgba, crisp: boolean) {
    const word = this.wordFor(text, size);
    const [w, h] = [word.w / this.dpr, word.h / this.dpr];
    const snap = (v: number) => (crisp ? Math.round(v * this.dpr) / this.dpr : v);
    this.tools.word.draw({ x: snap(x - w / 2), y: snap(y - HALO), w, h }, { uCanvas: this.canvas, uSize: [w, h], uTint: tint }, word);
  }

  /** Makes a line of text ahead of time, so that its first appearance costs nothing. */
  prepare(text: string, size: number) {
    this.wordFor(text, size);
  }

  private wordFor(text: string, size: number): Texture {
    const key = `${size} ${text}`;
    const known = this.words.get(key);
    if (known) return known;
    const ink = document.createElement('canvas');
    const g = ink.getContext('2d');
    if (!g) throw new Error('Fingertip: this browser has no 2D canvas.');
    const font = `600 ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    g.font = font;
    [ink.width, ink.height] = [Math.ceil((g.measureText(text).width + 2 * HALO) * this.dpr), Math.ceil((size * 1.35 + 2 * HALO) * this.dpr)];
    g.scale(this.dpr, this.dpr);
    [g.font, g.textBaseline, g.lineJoin, g.lineWidth] = [font, 'top', 'round', 4];
    [g.strokeStyle, g.fillStyle] = ['rgba(6,10,18,.9)', '#ffffff'];
    g.strokeText(text, HALO, HALO);
    g.fillText(text, HALO, HALO);
    const word = this.upload(ink, false);
    this.words.set(key, word);
    return word;
  }

  private forgetWords() {
    this.words.forEach((w) => this.gl.deleteTexture(w.id));
    this.words.clear();
  }

  /** Frees everything. A canvas that left the page gives its context back at once, since a browser keeps only a few. */
  dispose() {
    const { canvas } = this.gl;
    this.forgetWords();
    this.textures.forEach((t) => this.gl.deleteTexture(t));
    for (const tool of Object.values(this.tools)) tool.free();
    if (canvas instanceof HTMLCanvasElement && !canvas.isConnected) this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
