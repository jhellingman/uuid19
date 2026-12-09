/**
 * The 19-character cross-script alphabet shared across Latin, Greek, and Cyrillic.
 */
export declare const ALPHABET: "XTPMKHEBA9876543210";

/**
 * Supported string grouping formats for encoded UUID-19 values.
 * - `'uuid'`: Classic 8-4-4-4-12 grouping (36 characters total)
 * - `'quad'`: 8 blocks of 4 characters (39 characters total)
 * - `'none'`: Unformatted compact string (32 characters total)
 */
export type UUID19Format = "uuid" | "quad" | "none";

/**
 * Options for encoding a standard UUID into UUID-19.
 */
export interface EncodeUUID19Options {
  /**
   * Grouping style for the output string.
   * @default "uuid"
   */
  format?: UUID19Format;
}

/**
 * Formats a raw, unformatted 32-character UUID-19 string into the requested grouping style.
 */
export declare function formatUUID19(
    raw32: string,
    format?: UUID19Format
): string;

/**
 * Encodes a standard hexadecimal UUID string into a 32-character (plus optional hyphens) UUID-19 string.
 */
export declare function encodeUUID19(
    uuid: string,
    options?: EncodeUUID19Options
): string;

/**
 * Decodes and validates a UUID-19 string back into a canonical lowercase hexadecimal UUID.
 * Automatically strips hyphens/whitespace, normalizes Latin/Greek/Cyrillic homoglyphs,
 * and resolves single ambiguous lookalikes (`G`, `C`, `U`, `V`, `Y`) via the check digit.
 */
export declare function decodeUUID19(encodedStr: string): string;

/**
 * Validates whether a string is a syntactically and mathematically valid UUID-19 value
 * without throwing an error.
 */
export declare function isValidUUID19(encodedStr: string): boolean;

/**
 * Encodes a non-negative integer (or BigInt) into a fixed-length Base-19 string with trailing check character.
 *
 * @param num - Non-negative integer (`0 <= num < 19^(length - 1)`)
 * @param length - Total output length including 1 check character (default: `7`)
 */
export declare function encodeInt19(
    num: number | bigint,
    length?: number
): string;

/**
 * Decodes and validates a fixed-length Base-19 integer string back into a `bigint`.
 * Hyphens and spaces are ignored; homoglyphs and single ambiguous confusables are normalized.
 */
export declare function decodeInt19(encodedStr: string): bigint;

/**
 * Validates whether a string is a valid Base-19 integer code without throwing an error.
 */
export declare function isValidInt19(encodedStr: string): boolean;

/**
 * Options for creating a bijective Base-19 integer scrambler.
 */
export interface Scrambler19Options {
  /**
   * Total encoded string length including 1 check character.
   * @default 7
   */
  length?: number;
  /**
   * Secret multiplier (must not be 0 or divisible by 19).
   * @default 29075881n
   */
  multiplier?: bigint | number;
  /**
   * 'Secret' additive offset.
   * @default 1357912n
   */
  offset?: bigint | number;
  /**
   * Reject weak or trivial multipliers and offsets that produce poor diffusion.
   * @default true
   */
  strict?: boolean;
}

/**
 * Generated parameter set returned by `generateScramblerParams`.
 */
export interface GeneratedScramblerParams {
  length: number;
  multiplier: bigint;
  offset: bigint;
}

/**
 * Bijective 1-to-1 permutation over `[0, 19^(length - 1))`.
 */
export interface Scrambler19 {
  /** Total domain size (`19^(length - 1)`). */
  readonly modulus: bigint;
  /** Maps a sequential ID into a pseudorandom ID in the same domain. */
  scramble(id: bigint | number): bigint;
  /** Reverses `scramble()` back to the exact original ID. */
  unscramble(scrambledId: bigint | number): bigint;
}

/**
 * Creates a 1-to-1 reversible linear congruential scrambler for Base-19 integer codes.
 */
export declare function createScrambler19(
    options?: Scrambler19Options
): Scrambler19;

/**
 * Generates cryptographically random, well-diffused secret scrambler parameters
 * for a given code length.
 *
 * @param length - Total encoded string length including 1 check character (default: `7`)
 */
export declare function generateScramblerParams(
    length?: number
): GeneratedScramblerParams;
