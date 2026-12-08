/**
 * UUID-19: Human-friendly, cross-script (Latin/Greek/Cyrillic) UUID encoding
 * with Modulo-19 check-digit error detection and visual confusable recovery.
 */

export const ALPHABET = 'XTPMKHEBA9876543210';
const BASE = 19n;

// Unambiguous 1-to-1 homoglyphs and visual confusables
const HOMOGLYPH_MAP = {
  // Exact homoglyphs & case normalization (Latin, Cyrillic, Greek)
  a: 'A', '\u0410': 'A', '\u0430': 'A', '\u0391': 'A', '\u03B1': 'A', // A, А, а, Α, α
  b: 'B', '\u0412': 'B', '\u0432': 'B', '\u0392': 'B', '\u03B2': 'B', // B, В, в, Β, β
  e: 'E', '\u0415': 'E', '\u0435': 'E', '\u0395': 'E', '\u03B5': 'E', // E, Е, е, Ε, ε
  h: 'H', '\u041D': 'H', '\u043D': 'H', '\u0397': 'H', '\u03B7': 'H', // H, Н, н, Η, η
  k: 'K', '\u041A': 'K', '\u043A': 'K', '\u039A': 'K', '\u03BA': 'K', // K, К, к, Κ, κ
  m: 'M', '\u041C': 'M', '\u043C': 'M', '\u039C': 'M', '\u03BC': 'M', // M, М, м, Μ, μ
  p: 'P', '\u0420': 'P', '\u0440': 'P', '\u03A1': 'P', '\u03C1': 'P', // P, Р, р, Ρ, ρ
  t: 'T', '\u0422': 'T', '\u0442': 'T', '\u03A4': 'T', '\u03C4': 'T', // T, Т, т, Τ, τ
  x: 'X', '\u0425': 'X', '\u0445': 'X', '\u03A7': 'X', '\u03C7': 'X', // X, Х, х, Χ, χ

  // High-confidence digit confusables
  O: '0', o: '0', Q: '0', D: '0',
  '\u041E': '0', '\u043E': '0', // Cyrillic О, о
  '\u039F': '0', '\u03BF': '0', // Greek Ο, ο
  '\u0398': '0', '\u03B8': '0', // Greek Θ, θ

  I: '1', i: '1', l: '1', L: '1',
  '\u0406': '1', '\u0456': '1', // Cyrillic І, і
  '\u0399': '1', '\u03B9': '1', // Greek Ι, ι

  Z: '2', z: '2',
  '\u0396': '2', '\u03B6': '2', // Greek Ζ, ζ

  S: '5', s: '5',
  '\u0405': '5', '\u0455': '5', // Cyrillic Ѕ, ѕ

  '\u0413': '7', '\u0433': '7', // Cyrillic Г, г
};

// Multi-candidate visual confusables resolved deterministically via check-digit
const AMBIGUOUS_MAP = {
  G: ['6', '0'], g: ['6', '0'],
  C: ['0', '6'], c: ['0', '6'],
  '\u0421': ['0', '6'], '\u0441': ['0', '6'], // Cyrillic С, с
  U: ['0'], u: ['0'],
  V: ['X', '0'], v: ['X', '0'],
  Y: ['X', '7'], y: ['X', '7'],
  '\u03A5': ['X', '7'], '\u0423': ['X', '7'], // Greek Υ, Cyrillic У
};

/**
 * Computes the Modulo-19 weighted check value (0-18) for 31 payload digits.
 * Uses weights 1..18 (never a multiple of 19) so every position is protected.
 */
function computeCheckDigit(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const weight = (i % 18) + 1;
    sum += digits[i] * weight;
  }
  return sum % 19;
}

/**
 * Formats a raw 32-character UUID-19 string.
 * @param {string} raw32 - Unformatted 32-character UUID-19 string
 * @param {'uuid' | 'quad' | 'none'} [format='uuid'] - Grouping style
 * @returns {string}
 */
export function formatUUID19(raw32, format = 'uuid') {
  if (typeof raw32 !== 'string' || raw32.length !== 32) {
    throw new Error('Expected a raw 32-character string');
  }

  switch (format) {
    case 'uuid':
      // Classic 8-4-4-4-12 grouping (36 characters total)
      return `${raw32.slice(0, 8)}-${raw32.slice(8, 12)}-${raw32.slice(12, 16)}-${raw32.slice(16, 20)}-${raw32.slice(20, 32)}`;
    case 'quad':
      // 8 blocks of 4 characters (39 characters total)
      return raw32.match(/.{1,4}/g).join('-');
    case 'none':
      return raw32;
    default:
      throw new Error(`Unknown format '${format}'. Expected 'uuid', 'quad', or 'none'.`);
  }
}

// function digitsToUUID(digits) {
//   const payload = digits.slice(0, 31);
//   if (digits[31] !== computeCheckDigit(payload)) {
//     return null;
//   }
//
//   let value = 0n;
//   for (const d of payload) {
//     value = value * BASE + BigInt(d);
//   }
//
//   if (value >= (1n << 128n)) {
//     return null;
//   }
//
//   const hex = value.toString(16).padStart(32, '0');
//   return [
//     hex.slice(0, 8),
//     hex.slice(8, 12),
//     hex.slice(12, 16),
//     hex.slice(16, 20),
//     hex.slice(20, 32),
//   ].join('-');
// }

/**
 * Encodes a standard UUID string into a UUID-19 string.
 * @param {string} uuid - Standard 36-char (with hyphens) or 32-char hex UUID
 * @param {{ format?: 'uuid' | 'quad' | 'none' }} [options]
 * @returns {string}
 */
export function encodeUUID19(uuid, { format = 'uuid' } = {}) {
  if (typeof uuid !== 'string') {
    throw new TypeError('UUID must be a string');
  }

  const hex = uuid.replace(/-/g, '');
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) {
    throw new Error('Invalid UUID format');
  }

  let value = BigInt('0x' + hex);
  const raw32 = encodeBigIntFixed(value, 31);
  // const digits = new Array(31).fill(0);
  //
  // for (let i = 30; i >= 0; i--) {
  //   digits[i] = Number(value % BASE);
  //   value = value / BASE;
  // }
  //
  // const checkValue = computeCheckDigit(digits);
  // const fullDigits = [...digits, checkValue];
  // const raw32 = fullDigits.map((d) => ALPHABET[d]).join('');

  return formatUUID19(raw32, format);
}

/**
 * Decodes and validates a UUID-19 string back into a canonical lowercase hex UUID.
 * Automatically resolves cross-script homoglyphs and single ambiguous confusables.
 * @param {string} encodedStr
 * @returns {string}
 */
export function decodeUUID19(encodedStr) {
  if (typeof encodedStr !== 'string') {
    throw new TypeError('Encoded UUID-19 input must be a string');
  }

  const raw = encodedStr.replace(/[\s-]/g, '');
  if (raw.length !== 32) {
    throw new Error(`Expected 32 characters, got ${raw.length}`);
  }

  const maxUUID = (1n << 128n) - 1n;
  const value = decodeRawToBigInt(raw, maxUUID);

  const hex = value.toString(16).padStart(32, '0');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');

  //
  // const normalized = [];
  // let ambiguousIndex = -1;
  // let candidates = null;
  //
  // for (let i = 0; i < raw.length; i++) {
  //   const ch = raw[i];
  //   const mapped = HOMOGLYPH_MAP[ch] || ch;
  //   const alphabetIdx = ALPHABET.indexOf(mapped);
  //
  //   if (alphabetIdx !== -1) {
  //     normalized.push(alphabetIdx);
  //   } else if (AMBIGUOUS_MAP[ch]) {
  //     if (ambiguousIndex !== -1) {
  //       throw new Error(
  //         `Multiple ambiguous characters found at positions ${ambiguousIndex + 1} and ${i + 1}`
  //       );
  //     }
  //     ambiguousIndex = i;
  //     candidates = AMBIGUOUS_MAP[ch];
  //     normalized.push(-1);
  //   } else {
  //     throw new Error(`Invalid character '${ch}' at position ${i + 1}`);
  //   }
  // }
  //
  // // Path 1: No ambiguous characters
  // if (ambiguousIndex === -1) {
  //   const uuid = digitsToUUID(normalized);
  //   if (!uuid) {
  //     throw new Error('Checksum mismatch: typo detected in UUID-19 string');
  //   }
  //   return uuid;
  // }
  //
  // // Path 2: Attempt single-character disambiguation using check-digit
  // for (const candidateChar of candidates) {
  //   const attempt = [...normalized];
  //   attempt[ambiguousIndex] = ALPHABET.indexOf(candidateChar);
  //   const uuid = digitsToUUID(attempt);
  //   if (uuid) {
  //     return uuid;
  //   }
  // }
  //
  // throw new Error(
  //   `Could not resolve ambiguous character '${raw[ambiguousIndex]}' at position ${ambiguousIndex + 1}`
  // );
}

/**
 * Converts a non-negative BigInt into a fixed-length Base-19 string with trailing check character.
 */
function encodeBigIntFixed(valueBig, payloadLen) {
  let temp = valueBig;
  const digits = new Array(payloadLen).fill(0);

  for (let i = payloadLen - 1; i >= 0; i--) {
    digits[i] = Number(temp % BASE);
    temp = temp / BASE;
  }

  const checkValue = computeCheckDigit(digits);
  return [...digits, checkValue].map((d) => ALPHABET[d]).join('');
}

/**
 * Normalizes a stripped Base-19 string, validates its check character, and resolves
 * at most one ambiguous confusable character using the check digit.
 * Returns the decoded non-negative BigInt payload.
 */
function decodeRawToBigInt(raw, maxAllowedValue = null) {
  const normalized = [];
  let ambiguousIndex = -1;
  let candidates = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const mapped = HOMOGLYPH_MAP[ch] || ch;
    const alphabetIdx = ALPHABET.indexOf(mapped);

    if (alphabetIdx !== -1) {
      normalized.push(alphabetIdx);
    } else if (AMBIGUOUS_MAP[ch]) {
      if (ambiguousIndex !== -1) {
        throw new Error(
          `Multiple ambiguous characters found at positions ${ambiguousIndex + 1} and ${i + 1}`
        );
      }
      ambiguousIndex = i;
      candidates = AMBIGUOUS_MAP[ch];
      normalized.push(-1);
    } else {
      throw new Error(`Invalid character '${ch}' at position ${i + 1}`);
    }
  }

  const tryValidateDigits = (digits) => {
    const payload = digits.slice(0, -1);
    if (digits[digits.length - 1] !== computeCheckDigit(payload)) {
      return null;
    }
    let value = 0n;
    for (const d of payload) {
      value = value * BASE + BigInt(d);
    }
    if (maxAllowedValue !== null && value > maxAllowedValue) {
      return null;
    }
    return value;
  };

  if (ambiguousIndex === -1) {
    const result = tryValidateDigits(normalized);
    if (result === null) {
      throw new Error('Checksum mismatch: typo detected in encoded string');
    }
    return result;
  }

  for (const candidateChar of candidates) {
    const attempt = [...normalized];
    attempt[ambiguousIndex] = ALPHABET.indexOf(candidateChar);
    const result = tryValidateDigits(attempt);
    if (result !== null) {
      return result;
    }
  }

  throw new Error(
    `Could not resolve ambiguous character '${raw[ambiguousIndex]}' at position ${ambiguousIndex + 1}`
  );
}

/**
 * Checks whether a string is a valid UUID-19 value without throwing.
 * @param {string} encodedStr
 * @returns {boolean}
 */
export function isValidUUID19(encodedStr) {
  try {
    decodeUUID19(encodedStr);
    return true;
  } catch {
    return false;
  }
}

/**
 * Encodes a non-negative integer (or BigInt) into a fixed-length Base-19 string with check digit.
 * @param {number | bigint} num - Non-negative integer to encode
 * @param {number} [length=7] - Total output length including the 1 check character (default: 7)
 * @returns {string}
 */
export function encodeInt19(num, length = 7) {
  const valueBig = BigInt(num);
  if (valueBig < 0n) {
    throw new RangeError('Value must be a non-negative integer');
  }
  if (!Number.isInteger(length) || length < 2) {
    throw new RangeError('Total length must be at least 2 characters');
  }

  const payloadLen = length - 1;
  const maxVal = BASE ** BigInt(payloadLen);
  if (valueBig >= maxVal) {
    throw new RangeError(
      `Value ${valueBig} exceeds maximum capacity (${maxVal - 1n}) for length ${length}`
    );
  }

  let temp = valueBig;
  const digits = new Array(payloadLen).fill(0);
  for (let i = payloadLen - 1; i >= 0; i--) {
    digits[i] = Number(temp % BASE);
    temp = temp / BASE;
  }

  const checkValue = computeCheckDigit(digits);
  return [...digits, checkValue].map((d) => ALPHABET[d]).join('');
}

/**
 * Decodes and validates a fixed-length Base-19 integer string back into a BigInt.
 * @param {string} encodedStr - Encoded Base-19 string (minimum 2 characters, hyphens/spaces ignored)
 * @returns {bigint}
 */
export function decodeInt19(encodedStr) {
  if (typeof encodedStr !== 'string') {
    throw new TypeError('Input must be a string');
  }

  const raw = encodedStr.replace(/[\s-]/g, '');
  if (raw.length < 2) {
    throw new Error('Encoded string must be at least 2 characters long');
  }

  return decodeRawToBigInt(raw);
}

/**
 * Checks whether a string is a valid Base-19 integer code without throwing.
 * @param {string} encodedStr
 * @returns {boolean}
 */
export function isValidInt19(encodedStr) {
  try {
    decodeInt19(encodedStr);
    return true;
  } catch {
    return false;
  }
}


/**
 * Computes the modular multiplicative inverse of `a` modulo `m` (where gcd(a, m) === 1).
 */
function modInverse(a, m) {
  let [oldR, r] = [a % m, m];
  let [oldS, s] = [1n, 0n];

  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }

  return oldS < 0n ? oldS + m : oldS;
}
//
// /**
//  * Creates a 1-to-1 reversible bijective scrambler over the Base-19 domain [0, 19^(length - 1)).
//  * @param {{ length?: number, multiplier?: bigint | number, offset?: bigint | number }} [options]
//  */
// export function createScrambler19({
//                                     length = 7,
//                                     multiplier = 29075881n,
//                                     offset = 1357911n,
//                                   } = {}) {
//   if (!Number.isInteger(length) || length < 2) {
//     throw new RangeError('Total length must be at least 2 characters');
//   }
//
//   const payloadLen = length - 1;
//   const mod = BASE ** BigInt(payloadLen);
//
//   const a = ((BigInt(multiplier) % mod) + mod) % mod;
//   const b = ((BigInt(offset) % mod) + mod) % mod;
//
//   if (a === 0n || a % BASE === 0n) {
//       throw new Error('Multiplier must not be 0 or divisible by 19');
//   }
//   const aInv = modInverse(a, mod);
//   return {
//     modulus: mod,
//     scramble(id) {
//       const x = BigInt(id);
//       if (x < 0n || x >= mod) {
//         throw new RangeError('ID ${x} must be between 0 and ${mod - 1n}');
//       }
//       return (a * x + b) % mod;
//     },
//     unscramble(scrambledId) {
//       const y = BigInt(scrambledId);
//       if (y < 0n || y >= mod) {
//         throw new RangeError('Scrambled ID ${y} must be between 0 and ${mod - 1n}');
//       }
//       return ((((y - b) % mod) + mod) % mod * aInv) % mod;
//     },
//   };
// }

/**
 * Creates a 1-to-1 reversible bijective scrambler over the Base-19 domain [0, 19^(length - 1)).
 *
 * @param {object} [options]
 * @param {number} [options.length=7] - Total encoded string length including 1 check character
 * @param {bigint | number} [options.multiplier=29075881n] - Secret multiplier
 * @param {bigint | number} [options.offset=1357911n] - Secret additive offset
 * @param {boolean} [options.strict=true] - Reject weak/trivial multipliers and offsets
 */
export function createScrambler19({
                                    length = 7,
                                    multiplier = 29075881n,
                                    offset = 1357912n,
                                    strict = true,
                                  } = {}) {
  if (!Number.isInteger(length) || length < 2) {
    throw new RangeError('Total length must be at least 2 characters');
  }

  const payloadLen = length - 1;
  const mod = BASE ** BigInt(payloadLen);

  const a = ((BigInt(multiplier) % mod) + mod) % mod;
  const b = ((BigInt(offset) % mod) + mod) % mod;

  // 1. Mathematical requirement for a 1-to-1 bijection modulo 19^k
  if (a === 0n || a % BASE === 0n) {
    throw new Error('Multiplier must not be 0 or divisible by 19 (breaks bijection)');
  }

  // 2. Practical quality checks against weak diffusion
  if (strict && payloadLen >= 2) {
    if (a === 1n || a === mod - 1n) {
      throw new Error(
        'Weak multiplier: 1 and (modulus - 1) produce predictable sequential/reverse outputs'
      );
    }

    // Require multiplier to span at least one full Base-19 digit place
    if (a < BASE) {
      throw new Error(
        `Weak multiplier: ${a} is too small to diffuse across all ${payloadLen} payload characters`
      );
    }

    if (b === 0n || b % BASE === 0n) {
      throw new Error(
        `Weak offset: offset ${b} should not be 0 or divisible by 19`
      );
    }
  }

  const aInv = modInverse(a, mod);

  return {
    modulus: mod,

    scramble(id) {
      const x = BigInt(id);
      if (x < 0n || x >= mod) {
        throw new RangeError(`ID ${x} must be between 0 and ${mod - 1n}`);
      }
      return (a * x + b) % mod;
    },

    unscramble(scrambledId) {
      const y = BigInt(scrambledId);
      if (y < 0n || y >= mod) {
        throw new RangeError(`Scrambled ID ${y} must be between 0 and ${mod - 1n}`);
      }
      return ((((y - b) % mod) + mod) % mod * aInv) % mod;
    },
  };
}

/**
 * Generates well-diffused, coprime multiplier and offset values for a given code length.
 * @param {number} [length=7]
 * @returns {{ length: number, multiplier: bigint, offset: bigint }}
 */
export function suggestScramblerParams(length = 7) {

  if (!Number.isInteger(length) || length < 2) throw new RangeError('Total length must be at least 2 characters');

  const payloadLen = length - 1;
  const mod = BASE ** BigInt(payloadLen);

  // Scale golden ratio conjugate (~0.6180339887) to modulus for optimal Weyl/LCG diffusion
  let multiplier = (mod * 6180339887498948482n) / 10000000000000000000n;
  if (multiplier % BASE === 0n) multiplier += 1n;

  let offset = (mod * 3819660112501051518n) / 10000000000000000000n;
  if (offset % BASE === 0n) offset += 1n;

  return { length, multiplier, offset };
}

