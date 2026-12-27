'use client';

import { BASE_PATH } from './basePath';

const RASTER = /\.(png|jpe?g|webp)$/i;

/** The widths scripts/build-images.mjs makes; next.config.ts lists the same ones. */
export type ImageWidth = 320 | 800 | 1600;

/** Address of a photo's WebP copy: `/images/a/b.png` at 800 → `/img/a/b-800.webp`. */
export function imageVariant(src: string, width: ImageWidth): string {
  if (!src.startsWith('/images/') || !RASTER.test(src)) {
    throw new Error(`No resized copy of "${src}": only rasters under public/images have one.`);
  }
  return `${BASE_PATH}/img/${src.slice('/images/'.length).replace(RASTER, `-${width}.webp`)}`;
}

/** next/image loader (images.loaderFile): static export has no image server, so sizes are made at build. */
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  return imageVariant(src, width as ImageWidth);
}
