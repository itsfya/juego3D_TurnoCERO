import fs from 'fs';
import zlib from 'zlib';
import vm from 'vm';
import path from 'path';

const url = process.argv[2] || 'https://turno-cero-filo-del-abismo.vercel.app';
const outPng = process.argv[3] || path.resolve('Entregables/Codigo-QR.png');
const qrLibPath = path.resolve('public/codigo-qr.js');

const ctx = { console };
vm.runInNewContext(fs.readFileSync(qrLibPath, 'utf8') + '\nthis.CrearQR = CrearQR;', ctx);

const qr = new ctx.CrearQR(-1, 1); // Error correction M
qr.addData(url);
qr.make();

const modules = qr.getModuleCount();
const margin = 4;
const scale = 12;
const size = (modules + margin * 2) * scale;

const stride = 1 + size * 3;
const raw = Buffer.alloc(stride * size);
for (let y = 0; y < size; y++) {
  const rowStart = y * stride;
  raw[rowStart] = 0;
  const my = Math.floor(y / scale) - margin;
  for (let x = 0; x < size; x++) {
    const mx = Math.floor(x / scale) - margin;
    const dark = my >= 0 && mx >= 0 && my < modules && mx < modules && qr.isDark(my, mx);
    const idx = rowStart + 1 + x * 3;
    if (dark) {
      raw[idx] = 16; raw[idx + 1] = 21; raw[idx + 2] = 24;
    } else {
      raw[idx] = 255; raw[idx + 1] = 255; raw[idx + 2] = 255;
    }
  }
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8;
ihdr[9] = 2;
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

const idat = zlib.deflateSync(raw, { level: 9 });
const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const png = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);

fs.mkdirSync(path.dirname(outPng), { recursive: true });
fs.writeFileSync(outPng, png);

const cfgPath = path.resolve('Entregables/plantillas/qr_config.js');
fs.writeFileSync(cfgPath, `window.QR_TARGET_URL = ${JSON.stringify(url)};\n`, 'utf8');
console.log(`QR_OK ${size}x${size} url=${url} path=${outPng}`);
