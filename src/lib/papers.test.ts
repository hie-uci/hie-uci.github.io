import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bibtex, papers, papersOn } from '../data/papers';
import { SKY_KINDS, SKY_PAPERS, SKY_WORKS, type SkyPaper } from '../data/paperSky';
import { publications } from '../data/publications';
import { TOPICS } from '../data/topics';
import { labNews } from '../data/news';
import { thrustPapers } from '../data/thrustPapers';
import { matches, searchable } from './searchText';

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

test('the papers named under each research thrust have a page', () => {
  for (const { label, slug } of Object.values(thrustPapers).flat()) assert.ok(papers.some((p) => p.slug === slug), `${label}: ${slug}`);
});

test('every paper since 2026 is in the news, and the news runs from new to old', () => {
  const missing = publications.filter((p) => p.year >= 2026 && ['journal', 'conference'].includes(p.type) && !labNews.some((n) => n.link === p.link));
  assert.deepEqual(missing.map((p) => p.title), []);
  const months = labNews.map((n) => n.year * 12 + n.month);
  assert.deepEqual(months, [...months].sort((a, b) => b - a));
});

test('search ignores the kind of dash, the case and the order of words', () => {
  const title = searchable('A 19-dBm 110–142-GHz CMOS Power Amplifier, Md Hedayatullah Maktoomi, 2026');
  for (const q of ['110-142 GHz', '110–142', 'maktoomi 2026', 'power amplifier ']) assert.ok(matches(q, title), q);
  assert.ok(!matches('maktoomi 2015', title));
});

test('a word with a dash is searched as one word', () => {
  const amplifier = searchable('A 19-dBm 110–142-GHz CMOS power amplifier for the D-band');
  const localization = searchable('Source localization in wideband sensor networks, 2015');
  assert.ok(matches('D-band', amplifier) && matches('d‑band amplifier', amplifier) && matches('110-142 GHz', amplifier));
  assert.ok(!matches('D-band', localization) && !matches('2-D', localization) && matches('sensor 2015', localization));
});

test('BibTeX compiles in pdfLaTeX: no Greek letters, and & % # _ escaped', () => {
  for (const p of papers) {
    assert.doesNotMatch(bibtex(p), /[\u03bc\u00b5]/, p.id);
    const text = bibtex(p).split('\n').filter((line) => /^\s+(title|journal|booktitle|howpublished) =/.test(line)).join('\n');
    assert.doesNotMatch(text, /(^|[^\\])[&%#_]/, p.id);
  }
});

test('the paper sky holds whole, readable titles, and none of our own papers, which are its stars', () => {
  const sky = JSON.parse(readFileSync('public/data/paper-sky.json', 'utf8')) as SkyPaper[];
  assert.equal(sky.length, SKY_PAPERS);
  const own = new Set(publications.map((p) => p.title.toLowerCase().replace(/[^a-z0-9]/g, '')));
  sky.forEach(([year, ghz, kind, venue, title], i) => {
    assert.ok(year >= 1995 && year < 2027 && ghz >= 1 && ghz <= 1500 && kind in SKY_KINDS && venue, title);
    assert.ok(i === 0 || year >= sky[i - 1][0], 'sorted by year');
    assert.doesNotMatch(title, /[\\${}¿]|\b0\.\d+ m (CMOS|SiGe|BiCMOS|GaAs|InP)/, title);
    assert.ok(!own.has(title.toLowerCase().replace(/[^a-z0-9]/g, '')), title);
  });
  for (const work of SKY_WORKS) assert.ok(publications.some((p) => p.id === work.paper), work.paper);
});

test('every topic has its playable figure, a silent file that asks nothing of other hosts', () => {
  for (const { slug } of TOPICS) {
    const file = `public/figures/${slug}.html`;
    assert.ok(existsSync(file), file);
    const code = readFileSync(file, 'utf8');
    assert.match(code, /name="robots" content="noindex"/, slug);
    assert.doesNotMatch(code, /AudioContext|<audio|new Audio\(|getUserMedia|speechSynthesis/, slug);
    assert.doesNotMatch(code, /(src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|fetch\(|\/Users\//, slug);
  }
});
