// Zero-dependency ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1–6).
// Pure ES module compatible with both browsers and Node.js.

// Version table for EC Level M (ISO/IEC 18004 Table 9):
// totalData = total data codewords, ecPerBlock = EC codewords per block,
// blocks = number of equal-sized RS blocks, align = alignment pattern centers.
const VERSION_INFO_M = {
  1: { size: 21, totalData: 16, ecPerBlock: 10, blocks: 1, align: [] },
  2: { size: 25, totalData: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  3: { size: 29, totalData: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  4: { size: 33, totalData: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
  5: { size: 37, totalData: 86, ecPerBlock: 24, blocks: 2, align: [6, 30] },
  6: { size: 41, totalData: 108, ecPerBlock: 16, blocks: 4, align: [6, 34] },
};

// GF(256) tables with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGf() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

export function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function bchFormatInfo(ecBits, maskPattern) {
  // ecBits for M is 0 (0b00)
  const data = ((ecBits & 0x3) << 3) | (maskPattern & 0x7);
  let rem = data << 10;
  const poly = 0x537; // x^10 + x^8 + x^5 + x^4 + x^2 + x + 1
  for (let i = 14; i >= 10; i--) {
    if (rem & (1 << i)) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function chooseVersion(byteLen) {
  // Byte mode overhead: 4-bit mode + 8-bit length (for V1–V9) + up to 4-bit terminator -> ceil((12 + 8*n)/8)
  const minDataBytes = byteLen + 2;
  for (let v = 1; v <= 6; v++) {
    if (VERSION_INFO_M[v].totalData >= minDataBytes) return v;
  }
  throw new Error(`Input too long for QR V1–V6 EC-M (${byteLen} bytes)`);
}

function encodeDataCodewords(bytes, totalData) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator: Byte mode = 0100
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for versions 1–9)
  pushBits(bytes.length, 8);
  // Data bytes
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }
  // Terminator (up to 4 zero bits)
  const maxBits = totalData * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }

  // Alternate pad codewords 0xEC, 0x11
  let toggle = false;
  while (codewords.length < totalData) {
    codewords.push(toggle ? 0x11 : 0xec);
    toggle = !toggle;
  }
  return new Uint8Array(codewords);
}

function buildFinalCodewords(dataCodewords, info) {
  const blockLen = info.totalData / info.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < info.blocks; b++) {
    const slice = dataCodewords.slice(b * blockLen, (b + 1) * blockLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, info.ecPerBlock));
  }

  const final = [];
  for (let i = 0; i < blockLen; i++) {
    for (let b = 0; b < info.blocks; b++) {
      final.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < info.ecPerBlock; i++) {
    for (let b = 0; b < info.blocks; b++) {
      final.push(ecBlocks[b][i]);
    }
  }
  return new Uint8Array(final);
}

function createBaseMatrix(version, info) {
  const n = info.size;
  const modules = Array.from({ length: n }, () => new Uint8Array(n));
  const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

  const setFunc = (r, c, val) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    modules[r][c] = val ? 1 : 0;
    isFunc[r][c] = 1;
  };

  const placeFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        if (!inOuter) {
          setFunc(r, c, 0);
        } else {
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, isBorder || isCore ? 1 : 0);
        }
      }
    }
  };

  // 3 Finder patterns + separators
  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns (skip corners overlapping finder patterns)
  const align = info.align;
  for (const r of align) {
    for (const c of align) {
      if (isFunc[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(r + dr, c + dc, dist === 2 || dist === 0 ? 1 : 0);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const val = i % 2 === 0 ? 1 : 0;
    if (!isFunc[6][i]) setFunc(6, i, val);
    if (!isFunc[i][6]) setFunc(i, 6, val);
  }

  // Dark module (ISO/IEC 18004: (4*version + 9, 8))
  setFunc(4 * version + 9, 8, 1);

  // Reserve format info strips
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, n - 1 - i, 0);
  }
  for (let i = 0; i < 7; i++) {
    setFunc(n - 1 - i, 8, 0);
  }

  return { modules, isFunc };
}

function writeFormatInfo(modules, maskPattern) {
  const n = modules.length;
  const bits = bchFormatInfo(0b00, maskPattern); // EC Level M = 00
  const bit = (i) => (bits >>> i) & 1;

  // Around top-left finder
  const tlCols = [0, 1, 2, 3, 4, 5, 7, 8];
  for (let i = 0; i < 8; i++) modules[8][tlCols[i]] = bit(14 - i);
  const tlRows = [7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < 7; i++) modules[tlRows[i]][8] = bit(6 - i);

  // Bottom-left vertical strip + top-right horizontal strip
  for (let i = 0; i < 7; i++) modules[n - 1 - i][8] = bit(14 - i);
  for (let i = 0; i < 8; i++) modules[8][n - 8 + i] = bit(7 - i);
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function placeDataZigZag(modules, isFunc, codewords) {
  const n = modules.length;
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // skip vertical timing column
    for (let i = 0; i < n; i++) {
      const r = upward ? n - 1 - i : i;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let val = 0;
          if (bitIdx < totalBits) {
            val = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          modules[r][c] = val;
        }
      }
    }
    upward = !upward;
  }
}

function computePenalty(modules) {
  const n = modules.length;
  let penalty = 0;

  // Rule 1: runs of 5+ same color in rows and cols
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like pattern 10111010000 or 00001011101
  const matchPat = (arr, start) => {
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    let m1 = true;
    let m2 = true;
    for (let i = 0; i < 11; i++) {
      if (arr[start + i] !== p1[i]) m1 = false;
      if (arr[start + i] !== p2[i]) m2 = false;
    }
    return m1 || m2;
  };

  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n - 11; c++) {
      if (matchPat(modules[r], c)) penalty += 40;
    }
  }
  const col = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    for (let r = 0; r < n; r++) col[r] = modules[r][c];
    for (let r = 0; r <= n - 11; r++) {
      if (matchPat(col, r)) penalty += 40;
    }
  }

  // Rule 4: dark module ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) dark += modules[r][c];
  }
  const pct = (dark * 100) / (n * n);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  const version = chooseVersion(bytes.length);
  const info = VERSION_INFO_M[version];
  const dataCodewords = encodeDataCodewords(bytes, info.totalData);
  const finalCodewords = buildFinalCodewords(dataCodewords, info);

  const { modules: base, isFunc } = createBaseMatrix(version, info);
  placeDataZigZag(base, isFunc, finalCodewords);

  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestMatrix = null;

  for (let m = 0; m < 8; m++) {
    const candidate = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < info.size; r++) {
      for (let c = 0; c < info.size; c++) {
        if (!isFunc[r][c] && maskBit(m, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    writeFormatInfo(candidate, m);
    const p = computePenalty(candidate);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestMask = m;
      bestMatrix = candidate;
    }
  }

  return {
    version,
    size: info.size,
    ecLevel: 'M',
    mask: bestMask,
    matrix: bestMatrix.map((row) => Array.from(row)),
  };
}

export function renderQrSvg(text, options = {}) {
  const {
    pixelSize = 260,
    quietZone = 4,
    fg = '#000000',
    bg = '#ffffff',
  } = options;

  const qr = encodeQrMatrix(text);
  const full = qr.size + quietZone * 2;
  const rects = [];

  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.matrix[r][c] === 1) {
        rects.push(`<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="Kod QR ${text}"><rect width="${full}" height="${full}" fill="${bg}"/><g fill="${fg}">${rects.join('')}</g></svg>`;
}
