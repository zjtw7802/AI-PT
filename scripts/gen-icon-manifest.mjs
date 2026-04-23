import { readdirSync } from 'fs';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const ICONS_DIR = join(import.meta.dirname, '..', 'public', 'icons');

const libraries = ['chunk', 'tabler-filled', 'tabler-outline'];

const manifest = {};

for (const lib of libraries) {
  const libDir = join(ICONS_DIR, lib);
  const files = readdirSync(libDir).filter(f => f.endsWith('.svg'));
  const iconNames = files.map(f => f.replace(/\.svg$/, '')).sort();

  // Read first SVG to extract viewBox and determine style
  const firstSvg = readFileSync(join(libDir, files[0]), 'utf-8');

  // Extract viewBox
  const viewBoxMatch = firstSvg.match(/viewBox="([^"]+)"/);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : '';

  // Determine style: stroke or fill
  const isStroke = /stroke="currentColor"/.test(firstSvg) && /fill="none"/.test(firstSvg);
  const style = isStroke ? 'stroke' : 'fill';

  manifest[lib] = {
    count: iconNames.length,
    viewBox,
    style,
    icons: iconNames,
  };

  console.log(`${lib}: ${iconNames.length} icons, viewBox="${viewBox}", style="${style}"`);
}

writeFileSync(join(ICONS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('\nmanifest.json generated successfully!');
