/**
 * Makes the WebP files the site actually serves: every raster under public/images gets a 320, 800 and
 * 1600 px wide copy under public/img (never enlarged). src/lib/imageLoader.ts maps <Image> requests to
 * them. Runs before `dev` and `build`; a file is redone only when its source is newer.
 */
import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'public/images';
const OUT = 'public/img';
const WIDTHS = [320, 800, 1600]; // keep in step with images.deviceSizes / imageSizes in next.config.ts
const RASTER = /\.(png|jpe?g|webp)$/i;
const PARALLEL = 6;

const mtime = async (file) => (await stat(file).catch(() => null))?.mtimeMs ?? 0;

const names = (await readdir(SRC, { recursive: true })).filter((name) => RASTER.test(name));
const jobs = names.flatMap((name) => WIDTHS.map((width) => ({ name, width, out: path.join(OUT, name.replace(RASTER, `-${width}.webp`)) })));

const wanted = new Map();
for (const job of jobs) {
  if (wanted.has(job.out)) throw new Error(`${job.name} and ${wanted.get(job.out)} differ only in their extension; rename one of them.`);
  wanted.set(job.out, job.name);
}

let made = 0;
async function worker() {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    const source = path.join(SRC, job.name);
    if ((await mtime(job.out)) >= (await mtime(source))) continue;
    await mkdir(path.dirname(job.out), { recursive: true });
    await sharp(source).rotate().resize({ width: job.width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(job.out);
    made += 1;
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));

// Share cards, 1200 by 630 px, as JPEG because some sites do not show WebP: a film still, and each chip's own picture.
const CARD = { width: 1200, height: 630 };
const card = async (source, name) => {
  const out = path.join(OUT, 'share', `${name}.jpg`);
  if ((await mtime(out)) >= (await mtime(source))) return;
  await mkdir(path.dirname(out), { recursive: true });
  await sharp(source).resize({ ...CARD, fit: 'cover' }).jpeg({ quality: 86 }).toFile(out);
  made += 1;
};
/** The part of a chip's picture (2400 x 1334) that shows the whole die; the dark left end is for the page's words. */
const DIE_IN_PICTURE = { left: 400, top: 108, width: 2000, height: 1050 };
const chipCard = async (slug) => {
  const source = path.join('public/chips3d/stills', slug, 'wide-0.webp');
  const out = path.join(OUT, 'share', `${slug}.jpg`);
  if ((await mtime(out)) >= (await mtime(source))) return;
  await mkdir(path.dirname(out), { recursive: true });
  await sharp(source).extract(DIE_IN_PICTURE).resize(CARD).jpeg({ quality: 86 }).toFile(out);
  made += 1;
};
const dies = (await readdir(path.join(SRC, 'chips/die'))).filter((name) => RASTER.test(name));
await card('public/films/module-wide.webp', 'default');
await Promise.all(dies.map((name) => chipCard(name.replace(RASTER, ''))));

// A renamed or removed source leaves its copies behind; drop them so they are not published.
for (const name of await readdir(OUT, { recursive: true })) {
  const file = path.join(OUT, name);
  if (name.endsWith('.webp') && !wanted.has(file)) await rm(file);
}
console.log(`images: ${made} made, ${wanted.size + dies.length + 1 - made} up to date`);
