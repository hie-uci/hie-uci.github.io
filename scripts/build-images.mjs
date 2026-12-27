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

// A renamed or removed source leaves its copies behind; drop them so they are not published.
for (const name of await readdir(OUT, { recursive: true })) {
  const file = path.join(OUT, name);
  if (name.endsWith('.webp') && !wanted.has(file)) await rm(file);
}
console.log(`images: ${made} made, ${wanted.size - made} up to date`);
