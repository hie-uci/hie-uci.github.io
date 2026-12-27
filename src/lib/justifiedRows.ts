/**
 * Splits pictures into rows of equal width: a row's height is width / (sum of its aspect ratios), so rows
 * look even when those sums are close to each other. Picks the split whose sums stray least from `perRow`
 * (dynamic programming over the last break), which also leaves no orphan in the last row.
 * Returns the index of the first picture of each row.
 */
export function justifiedRows(ratios: number[], perRow: number): number[] {
  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }];
  for (let end = 1; end <= ratios.length; end++) {
    let sum = 0;
    let choice = { cost: Infinity, from: 0 };
    for (let start = end - 1; start >= 0; start--) {
      sum += ratios[start];
      // Relative row height against the wanted one; the logarithm treats twice and half as equally wrong.
      const cost = best[start].cost + Math.log(perRow / sum) ** 2;
      if (cost < choice.cost) choice = { cost, from: start };
    }
    best.push(choice);
  }
  const starts: number[] = [];
  for (let end = ratios.length; end > 0; end = best[end].from) starts.unshift(best[end].from);
  return starts;
}
