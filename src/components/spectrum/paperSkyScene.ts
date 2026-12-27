import { SKY_LINES, SKY_WORKS, type SkyPaper, type SkyWork } from '@/data/paperSky';

export const FIRST_YEAR = 1995;
export const LAST_YEAR = 2027;
const [LOW_GHZ, HIGH_GHZ] = [1, 1600];
const PLAY_MS = 12000;
const FLARE_YEARS = 0.9;
const WIDE = 760;

export interface SkyHit {
  title: string;
  source: string;
  x: number;
  y: number;
}

export interface PaperSkyHandle {
  setPapers(papers: SkyPaper[]): void;
  /** Show the sky as it stood at this time. */
  seek(year: number): void;
  play(): void;
  /** Index in SKY_KINDS; 0 shows all. */
  filter(kind: number): void;
  dispose(): void;
}

interface Options {
  still: boolean;
  onTime(year: number, papers: number): void;
  onHit(hit: SkyHit | null): void;
}

/** Papers as stars: year to the right, the frequency in the title upwards on a logarithmic axis. */
export function createPaperSky(canvas: HTMLCanvasElement, { still, onTime, onHit }: Options): PaperSkyHandle {
  const layer = document.createElement('canvas');
  const [a, b] = [canvas.getContext('2d'), layer.getContext('2d')];
  if (!a || !b) throw new Error('Paper sky: this browser has no 2D canvas.');
  const [ctx, stars] = [a, b];
  let papers: SkyPaper[] = [];
  let [W, H, dpr] = [0, 0, 1];
  let box = { l: 0, r: 0, t: 0, b: 0 };
  let [now, playing, elapsed, last, only] = [LAST_YEAR, false, 0, 0, 0];
  let [drawn, lit, raf, seen, played] = [0, 0, 0, false, false];
  let hot: { work?: SkyWork; paper?: SkyPaper } | null = null;

  const wide = () => W > WIDE;
  const X = (year: number) => box.l + ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * (box.r - box.l);
  const Y = (ghz: number) => box.b - (Math.log(ghz / LOW_GHZ) / Math.log(HIGH_GHZ / LOW_GHZ)) * (box.b - box.t);
  const font = (px: number, weight = 500) => `${weight} ${px}px ui-sans-serif, system-ui, -apple-system, sans-serif`;

  function resize() {
    const r = canvas.getBoundingClientRect();
    [W, H, dpr] = [r.width, r.height, Math.min(2, window.devicePixelRatio || 1)];
    canvas.width = layer.width = Math.round(W * dpr);
    canvas.height = layer.height = Math.round(H * dpr);
    box = { l: wide() ? 74 : 58, r: W - (wide() ? 182 : 14), t: 18, b: H - 34 };
    drawn = 0;
    wake();
  }

  /** Settled stars go to their own layer once, so that a frame only draws what is new. */
  function settle() {
    if (drawn === 0) {
      lit = 0;
      stars.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars.clearRect(0, 0, W, H);
      stars.globalCompositeOperation = 'lighter';
    }
    for (; drawn < papers.length && papers[drawn][0] <= now; drawn++) {
      const [year, ghz, kind] = papers[drawn];
      const on = only === 0 || kind === only;
      if (on) lit++;
      const size = (wide() ? 1.7 : 1.15) * (on && only ? 1.35 : 1);
      stars.fillStyle = !on ? 'rgba(80,120,160,.14)' : only ? 'rgba(125,211,252,.85)' : 'rgba(86,178,236,.62)';
      stars.fillRect(X(year) - size / 2, Y(ghz) - size / 2, size, size);
    }
  }

  function drawAxes() {
    ctx.font = font(wide() ? 13 : 11);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.lineWidth = 1;
    for (const [ghz, name] of [[1, '1 GHz'], [10, '10 GHz'], [100, '100 GHz'], [1000, '1 THz']] as const) {
      ctx.strokeStyle = ghz === 1000 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.10)';
      ctx.beginPath();
      ctx.moveTo(box.l, Y(ghz));
      ctx.lineTo(box.r, Y(ghz));
      ctx.stroke();
      ctx.fillStyle = ghz === 1000 ? '#ffffff' : '#9fb0c6';
      ctx.fillText(name, box.l - 9, Y(ghz));
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb0c6';
    for (let year = FIRST_YEAR; year < LAST_YEAR; year += wide() ? 5 : 10) ctx.fillText(String(year), X(year), box.b + 19);
  }

  function drawLines() {
    if (!wide()) return;
    ctx.textAlign = 'left';
    for (const line of SKY_LINES) {
      const alpha = Math.min(1, (now - line.from) / 2);
      if (alpha <= 0) continue;
      const y = Y(line.ghz);
      const shift = 'shift' in line ? line.shift : 0;
      const name = line.ghz >= 300 ? '0.3 THz' : `${line.ghz} GHz`;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(125,211,252,.5)';
      ctx.beginPath();
      ctx.moveTo(box.r + 4, y);
      ctx.lineTo(box.r + 14, y);
      ctx.stroke();
      ctx.font = font(13, 600);
      ctx.fillStyle = '#e2edf8';
      ctx.fillText(name, box.r + 20, y + shift);
      const room = ctx.measureText(name).width;
      ctx.font = font(13);
      ctx.fillStyle = '#9fb0c6';
      ctx.fillText(line.name, box.r + 26 + room, y + shift);
      ctx.globalAlpha = 1;
    }
  }

  function drawStar(x: number, y: number, r: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ctx.shadowColor = '#ffd200';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * 0.36 : r;
      ctx.lineTo(q * Math.sin((i * Math.PI) / 4), -q * Math.cos((i * Math.PI) / 4));
    }
    ctx.fill();
    ctx.restore();
  }

  const shown = (work: SkyWork) => only === 0 || work.kind === only;

  function drawWorks() {
    for (const work of SKY_WORKS) {
      if (work.when > now) continue;
      const [x, y, age] = [X(work.when), Y(work.ghz), now - work.when];
      const r = (wide() ? 9 : 6.5) * (hot?.work === work ? 1.5 : 1);
      if (playing && age < 1.6) {
        ctx.strokeStyle = `rgba(255,210,0,${0.8 * (1 - age / 1.6)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + age * 34, 0, 2 * Math.PI);
        ctx.stroke();
      }
      drawStar(x, y, r, shown(work) ? 1 : 0.22);
      if (!work.named || !wide() || !shown(work)) continue;
      ctx.font = font(14, 600);
      ctx.textAlign = 'right';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4,8,15,.9)';
      ctx.strokeText(work.label, x - 15, y);
      ctx.fillStyle = '#ffd200';
      ctx.fillText(work.label, x - 15, y);
    }
  }

  /** While time runs, the papers of the last months flare up behind a moving edge of light. */
  function drawFlare() {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = drawn - 1; i >= 0 && now - papers[i][0] < FLARE_YEARS; i--) {
      if (only && papers[i][2] !== only) continue;
      const fresh = 1 - (now - papers[i][0]) / FLARE_YEARS;
      ctx.fillStyle = `rgba(190,232,255,${0.75 * fresh})`;
      ctx.beginPath();
      ctx.arc(X(papers[i][0]), Y(papers[i][1]), 1 + 2.4 * fresh, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const edge = ctx.createLinearGradient(X(now) - 60, 0, X(now), 0);
    edge.addColorStop(0, 'rgba(56,189,248,0)');
    edge.addColorStop(1, 'rgba(56,189,248,.16)');
    ctx.fillStyle = edge;
    ctx.fillRect(X(now) - 60, box.t, 60, box.b - box.t);
  }

  function draw() {
    settle();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawAxes();
    ctx.drawImage(layer, 0, 0, W, H);
    if (playing) drawFlare();
    drawLines();
    drawWorks();
    if (hot?.paper) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(X(hot.paper[0]), Y(hot.paper[1]), 6, 0, 2 * Math.PI);
      ctx.stroke();
    }
    onTime(now, lit);
  }

  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    let best = 196; // px², the pointer's reach
    hot = null;
    for (const work of SKY_WORKS) {
      const d = (X(work.when) - x) ** 2 + (Y(work.ghz) - y) ** 2;
      if (work.when <= now && shown(work) && d < best) [best, hot] = [d, { work }];
    }
    for (let i = 0; i < drawn && !hot?.work; i++) {
      const paper = papers[i];
      const dx = X(paper[0]) - x;
      if (dx * dx > best || (only && paper[2] !== only)) continue;
      const d = dx * dx + (Y(paper[1]) - y) ** 2;
      if (d < best) [best, hot] = [d, { paper }];
    }
    const { work, paper } = hot ?? {};
    if (work) onHit({ title: work.label, source: `HIE Lab, ${Math.floor(work.when)}`, x: X(work.when), y: Y(work.ghz) });
    else if (paper) onHit({ title: paper[4], source: `${paper[3]}, ${Math.floor(paper[0])}`, x: X(paper[0]), y: Y(paper[1]) });
    else onHit(null);
    wake();
  }
  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return; // lifting the finger is not leaving: the name stays until the next touch
    hot = null;
    onHit(null);
    wake();
  };

  function play() {
    drawn = 0;
    playing = !still;
    now = still ? LAST_YEAR : FIRST_YEAR;
    elapsed = 0;
    wake();
  }

  /** Asks for a frame; at rest nothing is drawn. */
  function wake() {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function frame(clock: number) {
    raf = 0;
    if (!W) return;
    if (playing) {
      elapsed += last ? Math.min(50, clock - last) : 0; // a stall pauses the play and does not skip years
      last = clock;
      const t = Math.min(1, elapsed / PLAY_MS);
      // There are few papers before 2003: those years pass faster.
      now = FIRST_YEAR + (LAST_YEAR - FIRST_YEAR) * (t < 0.12 ? t * 2.2 : 0.264 + ((t - 0.12) / 0.88) * 0.736);
      if (t >= 1) [playing, now] = [false, LAST_YEAR];
    }
    draw();
    if (playing && seen) raf = requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointermove', pick);
  canvas.addEventListener('pointerdown', pick);
  canvas.addEventListener('pointerleave', leave);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const views = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      seen = entry.isIntersecting;
      if (seen) wake();
      if (entry.intersectionRatio > 0.4 && !played && papers.length) {
        played = true;
        play();
      }
    },
    { threshold: [0, 0.2, 0.41, 0.7] },
  );
  views.observe(canvas);
  resize();

  return {
    setPapers(next) {
      papers = next;
      drawn = 0;
      wake();
      if (!seen || played) return;
      played = true;
      play();
    },
    seek(year) {
      playing = false;
      if (year < now) drawn = 0;
      now = year;
      wake();
    },
    play,
    filter(kind) {
      only = kind;
      drawn = 0;
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener('pointermove', pick);
      canvas.removeEventListener('pointerdown', pick);
      canvas.removeEventListener('pointerleave', leave);
    },
  };
}
