/**
 * Genera los íconos PNG de la PWA sin dependencias: PNG RGBA de 8 bits escrito
 * a mano (IHDR + IDAT con zlib + IEND) con 2x2 de supersampling.
 *
 * La marca es la misma del favicon: fondo de tinta con la Z de cobre.
 *
 * Uso: npm run icons
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'icons');

const INK = [30, 26, 22];
const COPPER = [168, 72, 31];

/* ------------------------------ PNG ------------------------------ */

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;

  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }

  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);

  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));

  return Buffer.concat([length, body, crc]);
}

/** @param {number} size @param {(x: number, y: number) => number[]} colorAt */
function encodePng(size, colorAt) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits por canal
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const raw = Buffer.alloc(size * (size * 4 + 1));

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filtro "none"

    for (let x = 0; x < size; x += 1) {
      const [r, g, b] = colorAt(x, y);
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = 255;
    }
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------ Marca ------------------------------ */

/** Coordenadas de la Z en un cuadrado de 64 (igual que el favicon SVG). */
const Z_LEFT = 17;
const Z_RIGHT = 47;
const Z_TOP = 16;
const Z_BOTTOM = 48;
const BAR = 8;
const DIAGONAL_WIDTH = 7;

function isInsideZ(x, y) {
  if (x < Z_LEFT || x > Z_RIGHT || y < Z_TOP || y > Z_BOTTOM) {
    return false;
  }

  const inTopBar = y <= Z_TOP + BAR;
  const inBottomBar = y >= Z_BOTTOM - BAR;

  if (inTopBar || inBottomBar) {
    return true;
  }

  // Diagonal de arriba a la derecha hacia abajo a la izquierda.
  const progress = (y - Z_TOP) / (Z_BOTTOM - Z_TOP);
  const right = Z_RIGHT - progress * (Z_RIGHT - Z_LEFT);
  const left = right - DIAGONAL_WIDTH;

  return x >= Math.max(Z_LEFT, left) && x <= Math.min(Z_RIGHT, right);
}

/**
 * @param {number} size
 * @param {number} scale cuánto ocupa la marca del lienzo (1 = borde a borde)
 */
function iconColorAt(size, scale) {
  const supersample = 2;
  const inset = (1 - scale) / 2; // margen relativo para el ícono maskable

  return (x, y) => {
    let copperHits = 0;

    for (let sy = 0; sy < supersample; sy += 1) {
      for (let sx = 0; sx < supersample; sx += 1) {
        const px = (x + (sx + 0.5) / supersample) / size;
        const py = (y + (sy + 0.5) / supersample) / size;
        const u = ((px - inset) / scale) * 64;
        const v = ((py - inset) / scale) * 64;

        if (isInsideZ(u, v)) {
          copperHits += 1;
        }
      }
    }

    const ratio = copperHits / (supersample * supersample);

    return [
      Math.round(INK[0] + (COPPER[0] - INK[0]) * ratio),
      Math.round(INK[1] + (COPPER[1] - INK[1]) * ratio),
      Math.round(INK[2] + (COPPER[2] - INK[2]) * ratio),
    ];
  };
}

/* ------------------------------ Salida ------------------------------ */

mkdirSync(OUT_DIR, { recursive: true });

const ICONS = [
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  // Maskable: la marca entra en el 80% central que ningún recorte toca.
  { file: 'icon-maskable-512.png', size: 512, scale: 0.8 },
  { file: 'apple-touch-icon-180.png', size: 180, scale: 1 },
];

for (const { file, size, scale } of ICONS) {
  writeFileSync(join(OUT_DIR, file), encodePng(size, iconColorAt(size, scale)));
  console.log(`[icons] ${file} (${size}×${size})`);
}
