import { REACH, type Reading, Ranger } from '@/lib/soundRadar';

const SHOWN = 1.2; // metres on the axis
const [COLUMNS, ROWS] = [420, 170];

/** Navy to blue to white, by how far an echo stands above the noise. */
function shade(db: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, (db - 9) / 24));
  return t < 0.55 ? [8 + 40 * t, 16 + 200 * t, 32 + 350 * t] : [30 + 500 * (t - 0.55), 126 + 285 * (t - 0.55), 224 + 70 * (t - 0.55)];
}

/** Distance over time as a picture that runs to the left, with the reading as a gold line and the hand at the right. */
export class SoundRadarView {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly fall = document.createElement('canvas');
  private readonly paint: CanvasRenderingContext2D;
  private readonly step = new Ranger().step;
  private track: (number | null)[] = [];
  private pending: Float32Array | null = null;
  private size = { w: 0, h: 0, dpr: 1 };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const [ctx, paint] = [canvas.getContext('2d'), this.fall.getContext('2d')];
    if (!ctx || !paint) throw new Error('Laptop radar: this browser has no 2D canvas.');
    [this.ctx, this.paint] = [ctx, paint];
    [this.fall.width, this.fall.height] = [COLUMNS, ROWS];
    this.clear();
    this.resize();
  }

  clear() {
    this.paint.fillStyle = '#08101f';
    this.paint.fillRect(0, 0, COLUMNS, ROWS);
    this.track = [];
    this.pending = null;
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.size = { w: box.width, h: box.height, dpr: Math.min(2, window.devicePixelRatio || 1) };
    this.canvas.width = Math.round(box.width * this.size.dpr);
    this.canvas.height = Math.round(box.height * this.size.dpr);
  }

  /** Two periods make one column. */
  add({ profile, range }: Reading) {
    if (!this.pending) {
      this.pending = profile;
      return;
    }
    const both = this.pending.map((v, i) => Math.max(v, profile[i]));
    this.pending = null;
    this.paint.drawImage(this.fall, -1, 0);
    const column = this.paint.createImageData(1, ROWS);
    for (let y = 0; y < ROWS; y++) {
      const k = Math.round((((ROWS - 1 - y) / (ROWS - 1)) * SHOWN) / this.step);
      column.data.set([...shade(Math.max(both[k], both[Math.max(0, k - 1)], both[Math.min(both.length - 1, k + 1)])), 255], 4 * y);
    }
    this.paint.putImageData(column, COLUMNS - 1, 0);
    this.track.push(range);
    if (this.track.length > COLUMNS) this.track.shift();
  }

  private y = (metres: number) => this.size.h - 26 - (metres / SHOWN) * (this.size.h - 44);

  /** Distance at a height in the picture, for a hand that is dragged. */
  distanceAt(clientY: number) {
    const y = clientY - this.canvas.getBoundingClientRect().top;
    return Math.min(1.1, Math.max(0.1, ((this.size.h - 26 - y) / (this.size.h - 44)) * SHOWN));
  }

  draw(hand: number | null) {
    const { ctx, y } = this;
    const { w, h, dpr } = this.size;
    const roomy = w > 560;
    const [left, right] = [roomy ? 58 : 52, w - (roomy ? 92 : 64)];
    const [top, bottom] = [y(SHOWN), y(0)];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(this.fall, left, top, right - left, bottom - top);
    ctx.font = '500 13px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(255,255,255,.09)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#9fb0c6';
    for (let cm = 0; cm <= SHOWN * 100; cm += 20) {
      ctx.fillText(cm === SHOWN * 100 ? `${cm} cm` : String(cm), left - 8, y(cm / 100));
      ctx.beginPath();
      ctx.moveTo(left, y(cm / 100));
      ctx.lineTo(right, y(cm / 100));
      ctx.stroke();
    }
    this.drawTrack(left, right);
    ctx.fillStyle = '#cfd9e6'; // the laptop at distance zero
    ctx.fillRect(right + 12, bottom - 3, roomy ? 62 : 42, 5);
    ctx.fillRect(right + 18, bottom - 9, roomy ? 50 : 30, 3);
    if (hand !== null) this.drawHand(right + (roomy ? 43 : 33), y(Math.min(SHOWN, Math.min(REACH, hand))), roomy ? 1 : 0.8);
  }

  private drawTrack(left: number, right: number) {
    const { ctx, track, y } = this;
    ctx.strokeStyle = '#ffd200';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let pen = false;
    track.forEach((m, i) => {
      if (m === null || m > SHOWN) {
        pen = false;
        return;
      }
      const x = left + ((COLUMNS - track.length + i) / COLUMNS) * (right - left);
      if (pen) ctx.lineTo(x, y(m));
      else ctx.moveTo(x, y(m));
      pen = true;
    });
    ctx.stroke();
  }

  private drawHand(x: number, y: number, size: number) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#ffd200';
    ctx.beginPath();
    ctx.roundRect(-15, -4, 30, 12, 6);
    for (let i = 0; i < 4; i++) ctx.roundRect(-30, -4 + i * 3.1, 20, 2.5, 1.2);
    ctx.fill();
    ctx.restore();
  }
}
