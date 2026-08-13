/**
 * Lightweight image dimension probe (no native deps).
 * Supports PNG, JPEG, WEBP (VP8 / VP8L / VP8X).
 */

function readPng(buffer) {
  if (buffer.length < 24) return null;
  if (buffer.toString('ascii', 1, 4) !== 'PNG') return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function readJpeg(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (offset + 9 >= buffer.length) return null;
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const size = buffer.readUInt16BE(offset + 2);
    if (size < 2) break;
    offset += 2 + size;
  }
  return null;
}

function readWebp(buffer) {
  if (buffer.length < 30) return null;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') return null;
  if (buffer.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buffer.length >= 30) {
    const w = 1 + buffer[24] + (buffer[25] << 8) + (buffer[26] << 16);
    const h = 1 + buffer[27] + (buffer[28] << 8) + (buffer[29] << 16);
    return { width: w, height: h };
  }
  if (chunk === 'VP8 ' && buffer.length >= 30) {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L' && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  return null;
}

function getImageDimensions(buffer, mimeType = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 10) {
    return { width: null, height: null };
  }
  const mime = String(mimeType || '').toLowerCase();
  let dims = null;
  if (mime.includes('png')) dims = readPng(buffer);
  else if (mime.includes('jpeg') || mime.includes('jpg')) dims = readJpeg(buffer);
  else if (mime.includes('webp')) dims = readWebp(buffer);
  else {
    dims = readPng(buffer) || readJpeg(buffer) || readWebp(buffer);
  }
  if (!dims || !dims.width || !dims.height) {
    return { width: null, height: null };
  }
  return { width: dims.width, height: dims.height };
}

module.exports = { getImageDimensions };
