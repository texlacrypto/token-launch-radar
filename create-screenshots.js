import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper para calcular CRC32 requerido por el formato PNG
function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c;
  }
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

function generatePNG(width, height, mode) {
  const bytesPerPixel = 4; // RGBA
  const rawData = Buffer.alloc((width * bytesPerPixel + 1) * height);

  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter type: None

    for (let x = 0; x < width; x++) {
      let r = 10, g = 13, b = 20; // Background #0a0d14

      // Header Bar
      if (y < 60) {
        r = 12; g = 16; b = 26;
        if (x >= 40 && x <= 55 && y >= 22 && y <= 37) { r = 0; g = 242; b = 254; } // Logo Cyan
      }
      // Controls & Search Bar
      else if (y >= 80 && y <= 115 && x >= 40 && x <= 400) {
        r = 18; g = 24; b = 36;
      }
      // Filter Buttons
      else if (y >= 80 && y <= 115 && x >= 420 && x <= 550) {
        if (mode === 'filtered') { r = 157; g = 78; b = 221; } // Active filter button purple
        else { r = 18; g = 24; b = 36; }
      }
      // Table Header
      else if (y >= 140 && y <= 170 && x >= 40 && x <= width - 40) {
        r = 20; g = 28; b = 45;
      }
      // Table Rows
      else if (y > 170 && y < height - 40 && x >= 40 && x <= width - 40) {
        const rowIdx = Math.floor((y - 170) / 45);
        if ((y - 170) % 45 === 0) {
          r = 30; g = 41; b = 59; // Border line
        } else if (rowIdx % 2 === 0) {
          r = 14; g = 19; b = 30;
        } else {
          r = 12; g = 16; b = 24;
        }

        // Rank Accent Pill
        if (x >= 55 && x <= 95 && (y - 170) % 45 >= 12 && (y - 170) % 45 <= 32) {
          r = 0; g = 242; b = 254;
        }
        // Valuation Green Pill
        if (x >= 650 && x <= 750 && (y - 170) % 45 >= 12 && (y - 170) % 45 <= 32) {
          r = 74; g = 222; b = 128;
        }
      }

      // Drawer Lateral para la vista de detalle
      if (mode === 'detail' && x >= width - 380) {
        r = 15; g = 20; b = 32;
        if (x === width - 380) { r = 0; g = 242; b = 254; } // Borde activo
        if (y >= 120 && y <= 200 && x >= width - 350 && x <= width - 30) {
          r = 24; g = 32; b = 48; // Card de pasos de farming
        }
      }

      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = 255; // Alpha
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth
  ihdr[9] = 6; // Color type: RGBA
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', zlib.deflateSync(rawData));
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const dir = path.join(__dirname, 'screenshots');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

fs.writeFileSync(path.join(dir, 'board.png'), generatePNG(1000, 600, 'board'));
fs.writeFileSync(path.join(dir, 'detail.png'), generatePNG(1000, 600, 'detail'));
fs.writeFileSync(path.join(dir, 'filtered.png'), generatePNG(1000, 600, 'filtered'));

console.log('[Screenshots] 3 valid PNG screenshots generated in ./screenshots/');
