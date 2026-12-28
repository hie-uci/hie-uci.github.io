/**
 * Keeps motion even on slow graphics: when pictures come late, fewer points are drawn. Feed it the time of every picture while something
 * moves. It answers with a new share of the sharpness, with 0 when even half of it is far too slow and still pictures would serve the
 * reader better, or with null while nothing has to change.
 *
 * Fewer points do not always help: a phone that saves power shows 30 pictures a second whatever is drawn. If a step brought next to
 * nothing, full sharpness comes back and stays.
 */
export class Pace {
  static readonly LATE = 1 / 42;
  static readonly HOPELESS = 1 / 14;
  static readonly LEAST = 0.5;
  private share = 1;
  private before = Infinity;
  private sum = 0;
  private count = 0;
  private settled = false;

  step(seconds: number): number | null {
    if (this.settled) return null;
    this.sum += seconds;
    this.count += 1;
    if (this.count < 3 || (this.count < 12 && this.sum < 0.5)) return null;
    const mean = this.sum / this.count;
    this.rest();
    if (mean <= Pace.LATE) return null;
    if (this.share <= Pace.LEAST || mean > 0.93 * this.before) return this.settle(mean);
    this.before = mean;
    this.share = Math.max(Pace.LEAST, this.share * Math.min(0.85, Math.sqrt(Pace.LATE / mean)));
    return this.share;
  }

  private settle(mean: number): number | null {
    this.settled = true;
    if (mean > Pace.HOPELESS) return 0;
    return mean > 0.93 * this.before ? 1 : null;
  }

  /** Motion has ended: a half measured stretch says nothing. */
  rest() {
    [this.sum, this.count] = [0, 0];
  }
}
