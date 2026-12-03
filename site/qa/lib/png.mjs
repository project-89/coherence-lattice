import zlib from 'node:zlib';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Pure-Node PNG decoder (using zlib.inflateSync) returning 8-bit RGBA pixels.
 * Supports 8-bit RGB (colorType 2), RGBA (6), Grayscale (0), Grayscale+Alpha (4),
 * and Indexed-color (3) non-interlaced PNGs (including Puppeteer screenshots).
 */
export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let plte = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk ${type}`);
    }
    const chunkData = buf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      const compression = chunkData[10];
      const filter = chunkData[11];
      interlace = chunkData[12];
      if (bitDepth !== 8) {
        throw new Error(`Unsupported PNG bitDepth=${bitDepth} (expected 8)`);
      }
      if (compression !== 0 || filter !== 0) {
        throw new Error(`Unsupported PNG compression/filter: ${compression}/${filter}`);
      }
      if (interlace !== 0) {
        throw new Error(`Unsupported interlaced PNG (interlace=${interlace})`);
      }
    } else if (type === 'PLTE') {
      plte = chunkData;
    } else if (type === 'tRNS') {
      trns = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width === 0 || height === 0 || idatChunks.length === 0) {
    throw new Error('Missing IHDR or IDAT in PNG');
  }

  const bppByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = bppByType[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG colorType=${colorType}`);
  }

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const expectedLen = height * (stride + 1);
  if (inflated.length < expectedLen) {
    throw new Error(`Inflated PNG length mismatch: got ${inflated.length}, expected ${expectedLen}`);
  }

  const raw = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const inRowStart = y * (stride + 1);
    const filterType = inflated[inRowStart];
    const outRowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = inflated[inRowStart + 1 + x];
      const left = x >= bpp ? raw[outRowStart + x - bpp] : 0;
      const up = y > 0 ? raw[prevRowStart + x] : 0;
      const upLeft = x >= bpp && y > 0 ? raw[prevRowStart + x - bpp] : 0;

      let recon;
      if (filterType === 0) recon = val;
      else if (filterType === 1) recon = (val + left) & 0xff;
      else if (filterType === 2) recon = (val + up) & 0xff;
      else if (filterType === 3) recon = (val + ((left + up) >> 1)) & 0xff;
      else if (filterType === 4) recon = (val + paethPredictor(left, up, upLeft)) & 0xff;
      else throw new Error(`Unsupported PNG filter type ${filterType}`);

      raw[outRowStart + x] = recon;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  if (colorType === 6) {
    rgba.set(raw);
  } else if (colorType === 2) {
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
      rgba[j] = raw[i];
      rgba[j + 1] = raw[i + 1];
      rgba[j + 2] = raw[i + 2];
      rgba[j + 3] = 255;
    }
  } else if (colorType === 4) {
    for (let i = 0, j = 0; i < raw.length; i += 2, j += 4) {
      rgba[j] = raw[i];
      rgba[j + 1] = raw[i];
      rgba[j + 2] = raw[i];
      rgba[j + 3] = raw[i + 1];
    }
  } else if (colorType === 0) {
    for (let i = 0, j = 0; i < raw.length; i++, j += 4) {
      rgba[j] = raw[i];
      rgba[j + 1] = raw[i];
      rgba[j + 2] = raw[i];
      rgba[j + 3] = 255;
    }
  } else if (colorType === 3) {
    if (!plte) throw new Error('Indexed PNG missing PLTE chunk');
    for (let i = 0, j = 0; i < raw.length; i++, j += 4) {
      const idx = raw[i];
      rgba[j] = plte[idx * 3] ?? 0;
      rgba[j + 1] = plte[idx * 3 + 1] ?? 0;
      rgba[j + 2] = plte[idx * 3 + 2] ?? 0;
      rgba[j + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }

  return { width, height, data: rgba };
}

/**
 * Count distinct RGBA colors across sampled pixels.
 */
export function distinctColors(png, { maxSamples = 40000, quantizeShift = 0 } = {}) {
  const totalPixels = png.width * png.height;
  if (totalPixels === 0) return 0;
  const step = Math.max(1, Math.floor(totalPixels / maxSamples));
  const colors = new Set();
  const d = png.data;
  for (let p = 0; p < totalPixels; p += step) {
    const idx = p * 4;
    const r = d[idx] >> quantizeShift;
    const g = d[idx + 1] >> quantizeShift;
    const b = d[idx + 2] >> quantizeShift;
    const a = d[idx + 3] >> quantizeShift;
    colors.add(`${r},${g},${b},${a}`);
  }
  return colors.size;
}

/**
 * Fraction of non-transparent pixels (`a > 0`).
 */
export function nonTransparentRatio(png, { maxSamples = 40000 } = {}) {
  const totalPixels = png.width * png.height;
  if (totalPixels === 0) return 0;
  const step = Math.max(1, Math.floor(totalPixels / maxSamples));
  const d = png.data;
  let count = 0;
  let nonZero = 0;
  for (let p = 0; p < totalPixels; p += step) {
    count++;
    if (d[p * 4 + 3] > 0) nonZero++;
  }
  return count > 0 ? nonZero / count : 0;
}

/**
 * Fraction of pixels that differ from background/blank state.
 * - If PNG has transparency (< 99% opaque), returns non-transparent ratio.
 * - If PNG is opaque (e.g. Puppeteer elementHandle.screenshot over page bg),
 *   returns fraction of pixels differing from corner (0,0) RGB by > 6 Manhattan distance.
 */
export function nonBlankRatio(png, { maxSamples = 40000, threshold = 6 } = {}) {
  const totalPixels = png.width * png.height;
  if (totalPixels === 0) return 0;
  const ntRatio = nonTransparentRatio(png, { maxSamples });
  if (ntRatio < 0.99) return ntRatio;

  const step = Math.max(1, Math.floor(totalPixels / maxSamples));
  const d = png.data;
  const r0 = d[0];
  const g0 = d[1];
  const b0 = d[2];
  let count = 0;
  let nonBg = 0;
  for (let p = 0; p < totalPixels; p += step) {
    count++;
    const idx = p * 4;
    const diff = Math.abs(d[idx] - r0) + Math.abs(d[idx + 1] - g0) + Math.abs(d[idx + 2] - b0);
    if (diff > threshold) nonBg++;
  }
  return count > 0 ? nonBg / count : 0;
}

/**
 * Fraction of pixels differing between two decoded RGBA PNGs.
 */
export function pixelDiffRatio(pngA, pngB, { threshold = 10 } = {}) {
  if (!pngA || !pngB || pngA.width === 0 || pngA.height === 0 || pngB.width === 0 || pngB.height === 0) {
    return 0;
  }
  const w = Math.min(pngA.width, pngB.width);
  const h = Math.min(pngA.height, pngB.height);
  const maxTotal = Math.max(pngA.width * pngA.height, pngB.width * pngB.height);
  let diffCount = maxTotal - w * h;

  const dA = pngA.data;
  const dB = pngB.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const iA = (y * pngA.width + x) * 4;
      const iB = (y * pngB.width + x) * 4;
      const delta =
        Math.abs(dA[iA] - dB[iB]) +
        Math.abs(dA[iA + 1] - dB[iB + 1]) +
        Math.abs(dA[iA + 2] - dB[iB + 2]) +
        Math.abs(dA[iA + 3] - dB[iB + 3]);
      if (delta > threshold) diffCount++;
    }
  }
  return maxTotal > 0 ? diffCount / maxTotal : 0;
}
