// Projective bakes from the approved Blender cameras. Each texel records the
// incident lighting and finish of the visible surface at its reference pose.
// The client reprojects from rest position before moving a floor. A separate
// mobile atlas prevents sampling outside the reference frustum.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const output = fileURLToPath(new URL('../../apps/static/public/breakwater/', import.meta.url));
await mkdir(output, { recursive: true });
await sharp(fileURLToPath(new URL('../review/section.png', import.meta.url)))
  .resize(2048)
  .webp({ quality: 87, effort: 5, smartSubsample: true })
  .toFile(output + '/section-bake.webp');
for (const mobile of [false, true]) {
  const file = mobile ? 'mobile' : 'hero';
  const source = new URL('../review/' + file + '.png', import.meta.url);
  const input = sharp(fileURLToPath(source));
  const rect = mobile
    ? { left: 0, top: 0, width: 1080, height: 1920 }
    : { left: 1152, top: 0, width: 2688, height: 2160 };
  const variants = [
    ['first', mobile ? 512 : 800, 76],
    ['bake', mobile ? 1080 : 2560, 91],
    ['still', mobile ? 960 : 1920, 86],
  ];
  for (const [variant, width, quality] of variants) {
    const image = input.clone();
    if (variant !== 'still') image.extract(rect);
    const stats = await image
      .resize({ width })
      .webp({ quality, effort: 5, smartSubsample: true })
      .toFile(output + '/' + file + '-' + variant + '.webp');
    console.log(file, variant, stats.size);
  }
}
