import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import {
  ALPHABET,
  encodeUUID19,
  decodeUUID19,
  isValidUUID19,
  encodeInt19,
  decodeInt19,
  isValidInt19,
  createScrambler19,
  generateScramblerParams,
} from './uuid19.js';

describe('UUID-19', () => {
  const sampleUUID = '550e8400-e29b-41d4-a716-446655440000';

  it('encodes and decodes round-trip across all formatting styles', () => {
    const uuidFormat = encodeUUID19(sampleUUID, { format: 'uuid' });
    const quadFormat = encodeUUID19(sampleUUID, { format: 'quad' });
    const noneFormat = encodeUUID19(sampleUUID, { format: 'none' });

    assert.equal(uuidFormat.length, 36); // 8-4-4-4-12
    assert.equal(quadFormat.length, 39); // 4x8
    assert.equal(noneFormat.length, 32); // compact

    assert.equal(decodeUUID19(uuidFormat), sampleUUID);
    assert.equal(decodeUUID19(quadFormat), sampleUUID);
    assert.equal(decodeUUID19(noneFormat), sampleUUID);
  });

  it('handles boundary UUIDs (all zeros and all Fs)', () => {
    const minUUID = '00000000-0000-0000-0000-000000000000';
    // = XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
    const maxUUID = 'ffffffff-ffff-ffff-ffff-ffffffffffff';
    // = T9TXHTX3-5T98-02PH-16E2-H247479A1AME

    assert.equal(decodeUUID19(encodeUUID19(minUUID)), minUUID);
    assert.equal(decodeUUID19(encodeUUID19(maxUUID)), maxUUID);
  });

  it('normalizes lowercase, Cyrillic, and Greek homoglyphs seamlessly', () => {
    const encoded = encodeUUID19(sampleUUID, { format: 'none' });

    // Lowercase input
    assert.equal(decodeUUID19(encoded.toLowerCase()), sampleUUID);

    // Replace all letters in alphabet with Cyrillic equivalents
    const cyrillicMap = {
      A: '\u0410', B: '\u0412', E: '\u0415', H: '\u041D', K: '\u041A',
      M: '\u041C', P: '\u0420', T: '\u0422', X: '\u0425',
    };
    const cyrillicInput = encoded.replace(/[ABEHKMPTX]/g, (ch) => cyrillicMap[ch]);
    assert.equal(decodeUUID19(cyrillicInput), sampleUUID);

    // Replace all letters in alphabet with Greek equivalents
    const greekMap = {
      A: '\u0391', B: '\u0392', E: '\u0395', H: '\u0397', K: '\u039A',
      M: '\u039C', P: '\u03A1', T: '\u03A4', X: '\u03A7',
    };
    const greekInput = encoded.replace(/[ABEHKMPTX]/g, (ch) => greekMap[ch]);
    assert.equal(decodeUUID19(greekInput), sampleUUID);
  });

  it('auto-corrects unambiguous digit lookalikes (O->0, I/l->1, Z->2, S->5)', () => {
    const encoded = encodeUUID19(sampleUUID, { format: 'none' });
    const confused = encoded
      .replace(/0/g, 'O')
      .replace(/1/g, 'I')
      .replace(/2/g, 'Z')
      .replace(/5/g, 'S');

    assert.equal(decodeUUID19(confused), sampleUUID);
  });

  it('disambiguates single G/C confusables using the check digit', () => {
    let encodedWithZero = "X9ET0704-0P7M-3A5E-HKX0-EKA5259EB1HE";
    let encodedWithSix = "XTAKPMAH-1H6T-H1X9-P1X5-A98A4XMT619T";

    // Replace '0' with 'G' -> check-digit resolves 'G' back to '0'
    const zeroIdx = encodedWithZero.indexOf('0');
    const withGForZero =
      encodedWithZero.slice(0, zeroIdx) + 'G' + encodedWithZero.slice(zeroIdx + 1);
    assert.equal(decodeUUID19(withGForZero), decodeUUID19(encodedWithZero));

    // Replace '6' with 'G' -> check-digit resolves 'G' back to '6'
    const sixIdx = encodedWithSix.indexOf('6');
    const withGForSix =
      encodedWithSix.slice(0, sixIdx) + 'G' + encodedWithSix.slice(sixIdx + 1);
    assert.equal(decodeUUID19(withGForSix), decodeUUID19(encodedWithSix));
  });

  it('rejects multiple ambiguous characters to avoid false positives', () => {
    const encoded = encodeUUID19(sampleUUID, { format: 'none' });
    // Explicitly place 'G' at positions 0 and 1 so there are always 2 ambiguous chars
    const twoAmbiguous = 'GG' + encoded.slice(2);
    assert.throws(() => decodeUUID19(twoAmbiguous), /Multiple ambiguous/);
  });

  it('detects 100% of single-character substitutions', () => {
    const encoded = encodeUUID19(sampleUUID, { format: 'none' });

    for (let pos = 0; pos < encoded.length; pos++) {
      const originalChar = encoded[pos];
      for (const altChar of ALPHABET) {
        if (altChar === originalChar) continue;
        const mutated =
          encoded.slice(0, pos) + altChar + encoded.slice(pos + 1);
        assert.equal(
          isValidUUID19(mutated),
          false,
          `Failed to detect substitution ${originalChar}->${altChar} at pos ${pos}`
        );
      }
    }
  });

  it('detects 100% of adjacent character transpositions', () => {
    const encoded = encodeUUID19(sampleUUID, { format: 'none' });

    for (let pos = 0; pos < encoded.length - 1; pos++) {
      if (encoded[pos] === encoded[pos + 1]) continue;
      const swapped =
        encoded.slice(0, pos) +
        encoded[pos + 1] +
        encoded[pos] +
        encoded.slice(pos + 2);

      assert.equal(
        isValidUUID19(swapped),
        false,
        `Failed to detect swap at pos ${pos}`
      );
    }
  });

  it('round-trips a deterministic UUID-19 containing all 19 alphabet symbols', () => {
    // Build a 31-digit Base-19 array containing every digit 0..18 at least once
    // Index 0 must be 0 or 1 so the resulting integer fits within 128 bits
    const digits = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      10, 11, 12, 13, 14, 15, 16, 17, 18,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];

    // Convert the 31 Base-19 digits into a 128-bit hex UUID
    let value = 0n;
    for (const d of digits) {
      value = value * 19n + BigInt(d);
    }
    const hex = value.toString(16).padStart(32, '0');
    const pangramUUID = [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32),
    ].join('-');

    const encoded = encodeUUID19(pangramUUID, { format: 'uuid' });
    // = XTPMKHEB-A987-6543-210X-XXXXXXXXXXX0

    // 1. Verify every character of ALPHABET appears at least once
    for (const ch of ALPHABET) {
      assert.ok(
        encoded.includes(ch),
        `Expected encoded UUID-19 (${encoded}) to contain '${ch}'`
      );
    }

    // 2. Verify exact round-trip decoding
    assert.equal(decodeUUID19(encoded), pangramUUID);
  });

  it('passes round-trip, typo detection, and swap detection across 2,500 random UUIDs', () => {
    const COUNT = 2500;

    for (let n = 0; n < COUNT; n++) {
      const uuid = randomUUID();
      const encoded = encodeUUID19(uuid, { format: 'none' });

      // 1. Verify exact round-trip
      assert.equal(decodeUUID19(encoded), uuid);

      // 2. Verify a random single-character substitution is caught
      const pos = Math.floor(Math.random() * 32);
      const originalChar = encoded[pos];
      const otherChars = ALPHABET.replace(originalChar, '');
      const wrongChar = otherChars[Math.floor(Math.random() * otherChars.length)];
      const mutated = encoded.slice(0, pos) + wrongChar + encoded.slice(pos + 1);

      assert.equal(
        isValidUUID19(mutated),
        false,
        `Failed to detect single typo on ${uuid} at pos ${pos}`
      );

      // 3. Verify a random adjacent character swap is caught
      const swapPos = Math.floor(Math.random() * 31);
      if (encoded[swapPos] !== encoded[swapPos + 1]) {
        const swapped =
          encoded.slice(0, swapPos) +
          encoded[swapPos + 1] +
          encoded[swapPos] +
          encoded.slice(swapPos + 2);

        assert.equal(
          isValidUUID19(swapped),
          false,
          `Failed to detect adjacent swap on ${uuid} at pos ${swapPos}`
        );
      }
    }
  });
});

describe('Short Integer Base-19 & Scrambler', () => {
  it('encodes and decodes 7-character integer codes with full error detection', () => {
    const id = 16_777_215n; // Max 24-bit unsigned integer
    const code = encodeInt19(id, 7);

    assert.equal(code.length, 7);
    assert.equal(decodeInt19(code), id);
    assert.equal(decodeInt19(`${code.slice(0, 3)}-${code.slice(3)}`), id);

    // Every single-character mutation on the 7-char code must fail
    for (let pos = 0; pos < code.length; pos++) {
      for (const alt of ALPHABET) {
        if (alt === code[pos]) continue;
        const bad = code.slice(0, pos) + alt + code.slice(pos + 1);
        assert.equal(isValidInt19(bad), false);
      }
    }
  });

  it('enforces capacity bounds on encodeInt19', () => {
    const max7 = 19n ** 6n - 1n; // 47,045,880
    assert.equal(decodeInt19(encodeInt19(max7, 7)), max7);
    assert.throws(() => encodeInt19(max7 + 1n, 7), RangeError);
    assert.throws(() => encodeInt19(-1n, 7), RangeError);
  });

  it('scrambles and unscrambles bijectively with zero collisions', () => {
    const scrambler = createScrambler19({ length: 7 });
    const seenCodes = new Set();

    for (let i = 0n; i < 1000n; i++) {
      const scrambled = scrambler.scramble(i);
      const code = encodeInt19(scrambled, 7);

      // console.log(code + ' -> ' + i);

      assert.equal(seenCodes.has(code), false, `Collision detected for ID ${i}`);
      seenCodes.add(code);

      const decoded = decodeInt19(code);
      const recovered = scrambler.unscramble(decoded);
      assert.equal(recovered, i);
    }
  });

  it('scrambles and unscrambles 1,000 random IDs bijectively with zero collisions', () => {
    const scrambler = createScrambler19({ length: 7 });
    const maxVal = Number(scrambler.modulus); // 47,045,881 for length 7
    const seenInputs = new Set();
    const seenCodes = new Set();

    while (seenInputs.size < 1000) {
      const rand = BigInt(Math.floor(Math.random() * maxVal));
      if (seenInputs.has(rand)) continue;
      seenInputs.add(rand);

      const scrambled = scrambler.scramble(rand);
      const code = encodeInt19(scrambled, 7);

      // console.log(code + ' -> ' + rand);

      assert.equal(seenCodes.has(code), false, `Collision detected for ID ${rand}`);
      seenCodes.add(code);

      const decoded = decodeInt19(code);
      const recovered = scrambler.unscramble(decoded);
      assert.equal(recovered, rand);
    }
  });

  it('rejects invalid multipliers divisible by 19', () => {
    assert.throws(() => createScrambler19({ length: 7, multiplier: 19n }), /divisible by 19/);
    assert.throws(() => createScrambler19({ length: 7, multiplier: 38n }), /divisible by 19/);
    assert.throws(() => createScrambler19({ length: 7, multiplier: 0n }), /divisible by 19/);
  });

  it('scrambles and unscrambles 1,000 random IDs with custom length and BigInt parameters', () => {
    const length = 12; // 11 payload chars + 1 check char (~46.7 bits)
    const scrambler = createScrambler19({
      length,
      multiplier: 71_942_815_391_203n, // Custom large secret multiplier (not divisible by 19)
      offset: 19_283_746_501_928n,     // Custom large secret offset
    });

    const seenInputs = new Set();
    const seenCodes = new Set();

    // Generate 1,000 unique random 46-bit values safely within [0, 19^11)
    while (seenInputs.size < 1000) {
      const high = BigInt(Math.floor(Math.random() * 0x4000)); // 14 bits
      const low = BigInt(Math.floor(Math.random() * 0x100000000)); // 32 bits
      const rand = (high << 32n) | low;

      if (seenInputs.has(rand)) continue;
      seenInputs.add(rand);

      const scrambled = scrambler.scramble(rand);
      const code = encodeInt19(scrambled, length);

      // console.log(code + ' -> ' + rand);

      assert.equal(code.length, length);
      assert.equal(seenCodes.has(code), false, `Collision detected for ID ${rand}`);
      seenCodes.add(code);

      const decoded = decodeInt19(code);
      const recovered = scrambler.unscramble(decoded);
      assert.equal(recovered, rand);
    }

    // Also verify boundary values (0 and modulus - 1)
    for (const boundary of [0n, scrambler.modulus - 1n]) {
      const code = encodeInt19(scrambler.scramble(boundary), length);
      assert.equal(scrambler.unscramble(decodeInt19(code)), boundary);
    }
  });

  it('generates valid, well-diffused scrambler parameters across different lengths', () => {
    for (const length of [2, 5, 7, 8, 12, 16]) {
      const params = generateScramblerParams(length);
      assert.equal(params.length, length);

      // Must pass strict validation out of the box
      const scrambler = createScrambler19(params);

      // Keep only sample values that fit within this length's modulus
      const samples = [0n, 1n, 2n, 8n, 17n, 42n, scrambler.modulus - 1n].filter(
        (n) => n < scrambler.modulus
      );

      // Verify round-trip at domain boundaries and consecutive inputs
      for (const sample of samples) {
        const scrambled = scrambler.scramble(sample);
        assert.equal(scrambler.unscramble(scrambled), sample);
      }
    }
  });

  it('produces strong avalanche diffusion for consecutive IDs (0, 1, 2)', () => {
    const params = generateScramblerParams(7);
    const scrambler = createScrambler19(params);

    const code0 = encodeInt19(scrambler.scramble(0n), 7);
    const code1 = encodeInt19(scrambler.scramble(1n), 7);
    const code2 = encodeInt19(scrambler.scramble(2n), 7);

    // Consecutive IDs should differ in at least 4 out of 7 positions
    const countDiffs = (a, b) =>
      a.split('').filter((ch, idx) => ch !== b[idx]).length;

    assert.ok(countDiffs(code0, code1) >= 4, `Expected high diffusion between ${code0} and ${code1}`);
    assert.ok(countDiffs(code1, code2) >= 4, `Expected high diffusion between ${code1} and ${code2}`);
  });

  it('rejects invalid lengths in suggestScramblerParams', () => {
    assert.throws(() => generateScramblerParams(1), RangeError);
    assert.throws(() => generateScramblerParams(0), RangeError);
    assert.throws(() => generateScramblerParams(-5), RangeError);
    assert.throws(() => generateScramblerParams(3.5), RangeError);
  });

});
