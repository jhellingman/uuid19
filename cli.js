#!/usr/bin/env node

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  encodeUUID19,
  decodeUUID19,
  isValidUUID19,
  encodeInt19,
  decodeInt19,
  isValidInt19,
  createScrambler19,
  generateScramblerParams,
} from './uuid19.js';

const HELP_TEXT = `
UUID-19 CLI — Human-friendly, cross-script UUID & short-ID encoding

Usage:
  uuid-19 [command] [input] [options]

UUID-19 Commands:
  new                     Generate a random v4 UUID encoded as UUID-19 (default)
  encode <uuid>           Encode a standard hexadecimal UUID into UUID-19
  decode <uuid19>         Decode and validate a UUID-19 string back to hex UUID
  validate <uuid19>       Check if a UUID-19 string is valid (exits 0 or 1)

Short Integer Commands:
  encode-int <number>     Encode a non-negative integer into a Base-19 code
  decode-int <code>       Decode and validate a Base-19 integer code
  validate-int <code>     Check if a Base-19 integer code is valid (exits 0 or 1)
  scrambler-params        Generate random secret scrambler parameters (.env format)

Options:
  --format <style>        UUID output grouping: uuid (default), quad, none
  --length <n>            Total length for short integer codes (default: 7)
  --scramble              Encode and scramble an integer using a bijective permutation
  --descramble            Decode and unscramble a Base-19 code back to the original ID
  --multiplier <n>        Custom scrambler multiplier (not divisible by 19)
  --offset <n>            Custom scrambler additive offset
  --json                  Output scrambler-params as JSON instead of .env lines
  -h, --help              Show this help message

Environment Variables:
  UUID19_SCRAMBLER_LENGTH      Default code length when --length is omitted
  UUID19_SCRAMBLER_MULTIPLIER  Secret multiplier (overrides library default)
  UUID19_SCRAMBLER_OFFSET      Secret offset (overrides library default)

Examples:
  uuid-19
  uuid-19 new --format quad
  uuid-19 encode 550e8400-e29b-41d4-a716-446655440000
  uuid-19 decode XTPMKHEB-A987-6543-210X-TPMKHEBA9876
  uuid-19 42 --scramble
  uuid-19 7391824 --descramble
  uuid-19 scrambler-params --length 7
`.trim();

function parseBigIntValue(raw, label) {
  const cleaned = String(raw).trim().replace(/n$/i, '');
  if (!/^-?\d+$/.test(cleaned)) {
    throw new Error(`Invalid integer for ${label}: '${raw}'`);
  }
  return BigInt(cleaned);
}

function getEnvDefaults() {
  const envLength = process.env.UUID19_SCRAMBLER_LENGTH;
  const envMultiplier = process.env.UUID19_SCRAMBLER_MULTIPLIER;
  const envOffset = process.env.UUID19_SCRAMBLER_OFFSET;

  return {
    length: envLength ? Number(envLength) : 7,
    multiplier: envMultiplier
        ? parseBigIntValue(envMultiplier, 'UUID19_SCRAMBLER_MULTIPLIER')
        : undefined,
    offset: envOffset
        ? parseBigIntValue(envOffset, 'UUID19_SCRAMBLER_OFFSET')
        : undefined,
  };
}

function parseArgs(argv) {
  const env = getEnvDefaults();
  const args = [];
  let format = 'uuid';
  let length = env.length;
  let scramble = false;
  let descramble = false;
  let json = false;
  let multiplier = env.multiplier;
  let offset = env.offset;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(HELP_TEXT);
      process.exit(0);
    } else if (arg === '--format') {
      format = argv[++i];
      if (!format) throw new Error('Missing value for --format (expected uuid, quad, or none)');
    } else if (arg.startsWith('--format=')) {
      format = arg.split('=')[1];
    } else if (arg === '--length') {
      length = Number(argv[++i]);
    } else if (arg.startsWith('--length=')) {
      length = Number(arg.split('=')[1]);
    } else if (arg === '--scramble') {
      scramble = true;
    } else if (arg === '--descramble' || arg === '--unscramble') {
      descramble = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--multiplier') {
      multiplier = parseBigIntValue(argv[++i], '--multiplier');
    } else if (arg.startsWith('--multiplier=')) {
      multiplier = parseBigIntValue(arg.split('=')[1], '--multiplier');
    } else if (arg === '--offset') {
      offset = parseBigIntValue(argv[++i], '--offset');
    } else if (arg.startsWith('--offset=')) {
      offset = parseBigIntValue(arg.split('=')[1], '--offset');
    } else {
      args.push(arg);
    }
  }

  if (scramble && descramble) {
    throw new Error('Cannot specify both --scramble and --descramble');
  }

  return {
    command: args[0] || 'new',
    input: args[1],
    format,
    length,
    scramble,
    descramble,
    json,
    multiplier,
    offset,
  };
}

function readStdinIfPiped() {
  if (process.stdin.isTTY) return null;
  try {
    return readFileSync(0, 'utf8').trim();
  } catch {
    return null;
  }
}

function buildScrambler({ length, multiplier, offset }) {
  const opts = { length };
  if (multiplier !== undefined) opts.multiplier = multiplier;
  if (offset !== undefined) opts.offset = offset;
  return createScrambler19(opts);
}

try {
  const opts = parseArgs(process.argv.slice(2));
  const { command, format, length, scramble, descramble, json } = opts;
  const input = opts.input ?? readStdinIfPiped();

  switch (command) {
    case 'new':
    case 'generate': {
      console.log(encodeUUID19(randomUUID(), { format }));
      break;
    }

    case 'encode': {
      if (!input) throw new Error('Missing UUID to encode.');
      console.log(encodeUUID19(input, { format }));
      break;
    }

    case 'decode': {
      if (!input) throw new Error('Missing UUID-19 string to decode.');
      console.log(decodeUUID19(input));
      break;
    }

    case 'validate':
    case 'check': {
      if (!input) throw new Error('Missing UUID-19 string to validate.');
      const valid = isValidUUID19(input);
      console.log(valid ? 'valid' : 'invalid');
      process.exit(valid ? 0 : 1);
    }

    case 'encode-int': {
      if (!input) throw new Error('Missing integer to encode.');
      if (descramble) throw new Error('Cannot use --descramble with encode-int.');
      let value = parseBigIntValue(input, 'input');
      if (scramble) {
        value = buildScrambler(opts).scramble(value);
      }
      console.log(encodeInt19(value, length));
      break;
    }

    case 'decode-int': {
      if (!input) throw new Error('Missing Base-19 integer code to decode.');
      const clean = input.replace(/[\s-]/g, '');
      let value = decodeInt19(clean);
      if (descramble || scramble) {
        value = buildScrambler({ ...opts, length: clean.length }).unscramble(value);
      }
      console.log(value.toString());
      break;
    }

    case 'validate-int': {
      if (!input) throw new Error('Missing Base-19 integer code to validate.');
      const valid = isValidInt19(input);
      console.log(valid ? 'valid' : 'invalid');
      process.exit(valid ? 0 : 1);
    }

    case 'scrambler-params': {
      const params = generateScramblerParams(length);
      if (json) {
        console.log(
            JSON.stringify(
                {
                  length: params.length,
                  multiplier: params.multiplier.toString(),
                  offset: params.offset.toString(),
                },
                null,
                2
            )
        );
      } else {
        console.log(`UUID19_SCRAMBLER_LENGTH=${params.length}`);
        console.log(`UUID19_SCRAMBLER_MULTIPLIER=${params.multiplier}n`);
        console.log(`UUID19_SCRAMBLER_OFFSET=${params.offset}n`);
      }
      break;
    }

    default: {
      const clean = command.replace(/[\s-]/g, '');

      // Explicit --descramble always decodes & unscrambles, even if the code is all digits (0-9)
      if (descramble) {
        let value = decodeInt19(clean);
        value = buildScrambler({ ...opts, length: clean.length }).unscramble(value);
        console.log(value.toString());
        break;
      }

      // Explicit --scramble always encodes & scrambles a raw integer
      if (scramble) {
        const rawInt = parseBigIntValue(command, 'input');
        const scrambled = buildScrambler(opts).scramble(rawInt);
        console.log(encodeInt19(scrambled, length));
        break;
      }

      // Standard unscrambled shorthand auto-detection
      if (/^[0-9a-fA-F]{32}$/.test(clean) && command.includes('-')) {
        console.log(encodeUUID19(command, { format }));
      } else if (/^\d+$/.test(command)) {
        console.log(encodeInt19(BigInt(command), length));
      } else if (clean.length === 32 && isValidUUID19(command)) {
        console.log(decodeUUID19(command));
      } else if (clean.length >= 2 && clean.length !== 32 && isValidInt19(command)) {
        console.log(decodeInt19(clean).toString());
      } else {
        throw new Error(`Unknown command or invalid ID: '${command}'. Run 'uuid-19 --help' for usage.`);
      }
    }
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
