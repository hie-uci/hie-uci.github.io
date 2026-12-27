import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bibtex, papers, papersOn } from '../data/papers';
import { publications } from '../data/publications';
import { TOPICS } from '../data/topics';

const surname = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[^\p{L}. ]/gu, '')
    .split(/[. ]+/)
    .filter(Boolean)
    .at(-1)!
    .toLowerCase();

test('every published paper has a page, and no two share an address', () => {
  const missing = publications.filter((p) => ['journal', 'conference', 'preprint'].includes(p.type) && !papers.some((q) => q.publication.title === p.title));
  assert.deepEqual(missing.map((p) => p.title), []);
  assert.equal(new Set(papers.map((p) => p.slug)).size, papers.length);
});

test('the authors on a paper page are those of the publication list, in the same order', () => {
  for (const { id, authors, publication } of papers) {
    const listed = publication.authors.split(/,|\band\b/).filter((n) => n.trim()).map(surname);
    assert.deepEqual(authors.map(surname), listed, id);
  }
});

test('abstracts carry no leftover markup', () => {
  for (const { id, abstract = '' } of papers) assert.doesNotMatch(abstract, /[\\${}]|\^|<\/?[a-z]/i, id);
});

test('every topic has papers', () => {
  for (const { slug } of TOPICS) assert.ok(papersOn(slug).length >= 2, slug);
});

test('BibTeX names all authors and the DOI', () => {
  const pa = papers.find((p) => p.id === 'jssc26-pa')!;
  assert.match(bibtex(pa), /^@article\{jssc26-pa,[\s\S]*Md Hedayatullah Maktoomi and Xuyang Liu and Hamidreza Aghasi[\s\S]*10\.1109\/jssc\.2026\.3659771/);
});
