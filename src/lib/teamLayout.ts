/**
 * Ordering and layout rules shared by every card-style section of the team page
 * (PhD students, undergraduates, PhD/postdoc alumni), so adding or removing a person
 * never needs a layout edit.
 */

/** Surname used for ordering: the last word of the name, ignoring any "(Nickname)". */
export function lastName(name: string): string {
  const words = name.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
  return words[words.length - 1] ?? '';
}

/** A copy of `people` ordered alphabetically by surname, then by full name. */
export function sortByLastName<T extends { name: string }>(people: readonly T[]): T[] {
  return [...people].sort(
    (a, b) =>
      lastName(a.name).localeCompare(lastName(b.name), 'en', { sensitivity: 'base' }) ||
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
  );
}

/**
 * Width classes for one card in a centred, wrapping row. Four people lay out 2 x 2
 * (3 + 1 looks lopsided); two people sit side by side; any other count uses three
 * per row, with a short last row centred rather than hanging left.
 * Class names are written out in full so Tailwind can see them.
 */
export function cardWidthClass(count: number): string {
  if (count === 1) return 'w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]';
  if (count === 2 || count === 4) return 'w-full sm:w-[calc(50%-0.75rem)]';
  return 'w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]';
}

/** Container classes for the centred row; 2 x 2 and pairs get a narrower column. */
export function rowContainerClass(count: number): string {
  const base = 'flex flex-wrap justify-center gap-6 mx-auto';
  return count === 2 || count === 4 ? `${base} max-w-3xl` : base;
}
