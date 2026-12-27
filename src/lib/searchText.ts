/** Lower case, one kind of dash and one space: what is typed ("110-142 GHz") then finds what is printed ("110–142-GHz"). */
export const searchable = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Whether every word of the query occurs in the text, which went through `searchable`. A word with a dash ("D-band") stays one word. */
export const matches = (query: string, text: string) => query.trim().split(/\s+/).every((word) => text.includes(searchable(word)));
