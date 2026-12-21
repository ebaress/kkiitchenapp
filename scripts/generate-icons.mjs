// Genera los iconos PNG de la PWA a partir de public/icons/icon.svg (usa sharp).
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/icons/icon.svg');
const out = (n) => `public/icons/${n}`;
await sharp(svg).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(svg).resize(512, 512).png().toFile(out('icon-512.png'));
// Maskable: icono con margen de seguridad
const inner = await sharp(svg).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#059669' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(out('icon-512-maskable.png'));
await sharp(svg).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
console.log('Iconos generados');
