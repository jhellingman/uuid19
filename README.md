# UUID-19

**The exact same 32-character footprint and mental effort as a standard UUID, with built-in typo detection and cross-script keyboard safety.**

## Motivation

Standard hexadecimal UUIDs (`550e8400-e29b-41d4-a716-446655440000`) were designed for machines, not human eyes or keyboards:

1. **Zero Client-Side Error Detection:** Changing a single digit or swapping two characters still produces a syntactically valid UUID. If a user mistypes a recovery code, support ID, or serial key, the app cannot catch the mistake locally. It will send a bad query to the backend and fail with a generic "not found" error (or, for sequential UUIDv1/v6/v7 IDs, risk hitting a neighboring record).
2. **Visual Ambiguity:** Characters like `0`/`O`, `1`/`I`/`l`, and `5`/`S` are easily misread when printed or read aloud.
3. **Keyboard Layout Friction:** Standard hex uses `C`, `D`, and `F`—letters that do not exist or look completely different on Cyrillic and Greek keyboards, forcing users to switch keyboard layouts or accidentally enter homoglyphs.

**UUID-19** solves all three problems while keeping the **exact same 32-character length** (36 characters with standard `8-4-4-4-12` hyphens) so it fits into existing UI inputs, database columns, and user expectations without extra length.

That UUID shown above is `X9ET3AT2-P2B3-3835-65A6-868KT5972MHK` in UUID-19 format. It can also be entered as `x9et3at2-p2b3-3835-65a6-868kt5972mhk`, or even as `х9ет-3ат2-р2в3-3835-65а6-868к-т597-2мнк` or `χ9ετ 3ατ2 ρ2β3 3835 65α6 868κ τ597 2μηκ` if the user happens to have a Cyrillic or Greek keyboard.

## Use Cases

**UUID-19** is ideal whenever an existing system uses 128-bit UUIDs under the hood, cannot shorten them, and still requires humans to read, write, or type them across international keyboards:

* **Software License Keys & Activation Codes:** Catch single-character typos immediately on the client side when users transcribe codes from invoices, emails, or printed certificates.
* **Cross-Border Logistics & Waybill Tracking:** Let operators across Western Europe (Latin), Greece (Greek), and Eastern Europe/Central Asia (Cyrillic) enter the same tracking ID without switching keyboard layouts or triggering hidden homoglyph errors.
* **Customer Support & Incident Reference IDs:** Validate ticket or error tokens in the browser before querying backend logs, eliminating failed lookups from misread `0`/`O`, `1`/`I`, or `5`/`S` characters.
* **IoT Device Stickers & Hardware Provisioning:** Print 128-bit device IDs on chassis labels that always start with a letter (`X` or `T`—safe for hostnames, SSIDs, and variable names) and reject manual setup typos instantly.
* **Paper Recovery Keys & Offline Backups:** Recover handwritten lookalikes (`0`/`O`, `1`/`I`/`l`, `2`/`Z`, `5`/`S`, `6`/`G`/`C`) automatically via visual normalization and Modulo-19 check-digit disambiguation.

> **When not to use:** For pure machine-to-machine APIs where humans never read or type the identifier, standard hexadecimal or binary UUIDs are simpler and require zero encoding overhead. For scenarios where the ID or token does not require the full 132-bit capacity of a UUID, shorter tokens are strongly preferred. See [Short Base-19 Codes and Bijective Scrambling](#short-base-19-codes-and-bijective-scrambling) for that use case.

## How It Works

* **19-Character Cross-Script Alphabet:** `XTPMKHEBA9876543210`
  * Every single letter in this set shares an identical visual glyph across **Latin, Greek, and Cyrillic** scripts (`A/Α/А`, `B/Β/В`, `E/Ε/Е`, `H/Η/Н`, `K/Κ/К`, `M/Μ/М`, `P/Ρ/Р`, `T/Τ/Т`, `X/Χ/Х`).
  * Placing letters first guarantees that every UUID-19 begins with `X` or `T`, making it safe to use directly as a programming identifier or HTML/CSS ID without a prefix.
  * Visually ambiguous letters (`I`, `O`, `S`, `Z`, `G`, `C`) are excluded from output.
* **31 Data Characters + 1 Check Character:**
  * Because $\log_2(19) \approx 4.25\text{ bits}$, a full 128-bit UUID fits into **31 Base-19 characters** ($131.69\text{ bits}$ capacity).
  * The **32nd character** is a positionally weighted checksum modulo 19.
* **Prime-Modulus Error Guarantees:**
  * Because **19 is a prime number**, Modulo-19 weighted arithmetic detects **100% of single-character typos** and **100% of adjacent character swaps** immediately on the client side.
* **Smart Input Normalization:**
  * Users can type in lowercase, uppercase, Latin, Greek, or Cyrillic—or accidentally type lookalikes like `O` for `0` or `I` for `1`—and the decoder automatically normalizes them.
  * Single ambiguous lookalikes (such as typing `G` or `C` for `6` or `0`) are deterministically resolved using the check digit.


## Comparison

| Feature                           | Standard UUID (Hex)        | UUID-19                        |
|:----------------------------------|:---------------------------|:-------------------------------|
| **Payload Characters**            | 32                         | 31                             |
| **Check Characters**              | 0                          | 1 (Modulo-19)                  |
| **Total Length**                  | 32 chars (36 with hyphens) | **32 chars (36 with hyphens)** |
| **Single-Typo Detection**         | 0%                         | **100%**                       |
| **Adjacent Swap Detection**       | 0%                         | **100%**                       |
| **Latin / Greek / Cyrillic Safe** | No (`C`, `D`, `F` differ)  | **Yes (100% shared glyphs)**   |


## Prior Art & Comparison

Several established encodings address parts of the human-readability problem, but **UUID-19** combines cross-script keyboard safety, prime-modulus error detection, and the exact 32-character UUID footprint:

| Encoding                | Total Length (128-bit)    | Check Digit           | Case-Insensitive | Cross-Script Safe (Latin / Greek / Cyrillic) |
|:------------------------|:--------------------------|:----------------------|:-----------------|:---------------------------------------------|
| **Standard UUID (Hex)** | 32 chars (+4 hyphens)     | None                  | Yes              | No (`C`, `D`, `F` differ)                    |
| **Crockford's Base32**  | 26–27 chars               | Optional (Mod-37)     | Yes              | No (Latin-only letters)                      |
| **Base58Check**         | ~22–28 chars              | Yes (SHA-256)         | No (mixed-case)  | No (Latin-only letters)                      |
| **UUID-19**             | **32 chars (+4 hyphens)** | **Built-in (Mod-19)** | **Yes**          | **Yes (`0–9`, `ABEHKMPTX`)**                 |

* **Crockford's Base32:** Inspired UUID-19's lookalike normalization (`O→0`, `I/L→1`) and prime-modulus check digit, but compresses UUIDs to 26–27 characters and uses Latin-specific letters (`C`, `D`, `F`, `G`, `J`, `N`, `Q`, `R`, `S`, `V`, `W`, `Y`, `Z`).
* **Base58 / Base58Check:** Removes visually ambiguous characters (`0`, `O`, `I`, `l`), but relies on case-sensitive mixed-case Latin letters, making manual entry harder across different keyboard layouts.
* **Cross-Script License Plate Alphabets:** Similar to international vehicle registration plates (such as Russian plates using `А, В, Е, К, М, Н, О, Р, С, Т, У, Х` for cross-border legibility), UUID-19 restricts its letter set to glyphs shared across **Latin, Greek, and Cyrillic** while removing `O` and `C`/`У` to eliminate visual ambiguity.


## Usage

```javascript
import { encodeUUID19, decodeUUID19, isValidUUID19 } from './uuid19.js';

const uuid = '550e8400-e29b-41d4-a716-446655440000';

// Encode with standard 8-4-4-4-12 UUID grouping (default, 36 chars)
const id = encodeUUID19(uuid);
// => 'X9ET3AT2-P2B3-3835-65A6-868KT5972MHK'

// Optional formatting: 'quad' (8x4) or 'none' (32 chars)
const quadId = encodeUUID19(uuid, { format: 'quad' });
const compactId = encodeUUID19(uuid, { format: 'none' });

// Decode back to standard UUID (tolerates hyphens, spaces, lowercase, Cyrillic/Greek, and O/I/S lookalikes)
const decoded = decodeUUID19(id.toLowerCase());
// => '550e8400-e29b-41d4-a716-446655440000'

// Validate without throwing
isValidUUID19(id); // => true
```

## CLI Usage

Generate, encode, decode, validate, and scramble identifiers directly from the terminal using `npx` (or install globally with `npm install -g uuid-19`):

### UUID-19 Commands

```bash
# Generate a new random v4 UUID-19 (default 8-4-4-4-12 format)
npx uuid-19

# Generate in 4-character blocks ('quad') or unformatted ('none')
npx uuid-19 new --format quad
npx uuid-19 new --format none

# Encode an existing hexadecimal UUID
npx uuid-19 encode 550e8400-e29b-41d4-a716-446655440000

# Decode a UUID-19 string back to a standard hexadecimal UUID
npx uuid-19 decode XH8E9K2M-4P7T-1A3B-5E0K-9M2A7T1X83P4

# Auto-detect format (encodes hex UUIDs, decodes UUID-19 strings)
npx uuid-19 550e8400-e29b-41d4-a716-446655440000

# Validate in shell scripts (prints 'valid'/'invalid' and exits 0 or 1)
npx uuid-19 validate XH8E9K2M-4P7T-1A3B-5E0K-9M2A7T1X83P4

# Pipe input via stdin
uuidgen | npx uuid-19 encode
```

### Short Integer & Scrambler Commands

```bash
# Encode and decode a sequential integer (default length: 7 characters)
npx uuid-19 encode-int 42
npx uuid-19 decode-int XXXXX4K

# Scramble a sequential ID on encode and descramble it back on decode
npx uuid-19 42 --scramble
npx uuid-19 7391824 --descramble

# Validate a short Base-19 code in shell scripts
npx uuid-19 validate-int 7391824

# Generate cryptographically random scrambler secrets (.env format or --json)
npx uuid-19 scrambler-params --length 7 > .env
npx uuid-19 scrambler-params --length 12 --json
```

### Environment Variables

The CLI automatically reads your scrambler configuration from environment variables whenever `--length`, `--multiplier`, or `--offset` are not passed as flags:

| Variable                      | Description                                                                        |
|:------------------------------|:-----------------------------------------------------------------------------------|
| `UUID19_SCRAMBLER_LENGTH`     | Default code length when `--length` is omitted (default: `7`).                     |
| `UUID19_SCRAMBLER_MULTIPLIER` | Secret multiplier (accepts plain integers or `BigInt` strings ending in `n`).      |
| `UUID19_SCRAMBLER_OFFSET`     | Secret additive offset (accepts plain integers or `BigInt` strings ending in `n`). |

```bash
# Load generated .env secrets directly in Node.js 20.6+
node --env-file=.env cli.js 42 --scramble
```



## Running Tests

```bash
node --test uuid19.test.js
```


<details>
<summary><strong>Mathematical Proof of Error-Detection Guarantees</strong></summary>

Let a UUID-19 string consist of 32 symbols mapped to integers $d_0, d_1, \dots, d_{31} \in \mathbb{Z}_{19} = \{0, 1, \dots, 18\}$, where $d_0 \dots d_{30}$ encode the 128-bit UUID and $d_{31}$ is the check character.

Define the weight function $w(i)$ for position $i \in \{0, 1, \dots, 31\}$ as:

$$
w(i) = \begin{cases}
(i \bmod 18) + 1 & \text{for } 0 \le i \le 30 \\
18 \equiv -1 \pmod{19} & \text{for } i = 31
\end{cases}
$$

A UUID-19 string is valid if and only if:

$$
S = \sum_{i=0}^{31} w(i) \cdot d_i \equiv 0 \pmod{19}
$$

Because **$19$ is a prime number**, $\mathbb{Z}_{19}$ forms a finite field $\mathbb{F}_{19}$ with no zero divisors ($a \cdot b \equiv 0 \pmod{19} \iff a \equiv 0$ or $b \equiv 0$).

#### 1. 100% Single-Character Substitution Detection
Suppose a single character at position $k \in \{0, \dots, 31\}$ is changed from $d_k$ to $d'_k \neq d_k$. The checksum shifts by:

$$
\Delta S \equiv w(k)(d'_k - d_k) \pmod{19}
$$

Since $w(k) \in \{1, \dots, 18\}$ is never $0 \pmod{19}$ and $1 \le |d'_k - d_k| \le 18$, neither factor is zero in $\mathbb{F}_{19}$. Therefore $\Delta S \not\equiv 0 \pmod{19}$, guaranteeing **100% detection of single-character typos**.

#### 2. 100% Adjacent & Near-Adjacent Transposition Detection
Suppose two distinct characters at positions $j$ and $k$ ($d_j \neq d_k$) are swapped. The checksum shifts by:

$$
\Delta S \equiv \big(w(j) - w(k)\big)(d_k - d_j) \pmod{19}
$$

For any two positions within $17$ characters of each other ($1 \le |j - k| \le 17$), as well as across the payload-to-check-digit boundary ($w(30) = 13 \neq w(31) = 18$), $w(j) \not\equiv w(k) \pmod{19}$. Since $d_k - d_j \not\equiv 0 \pmod{19}$, $\Delta S \not\equiv 0 \pmod{19}$, guaranteeing **100% detection of all adjacent swaps** (and any transposition up to 17 positions apart).

#### 3. Unique Single-Ambiguity Resolution
If a single out-of-alphabet lookalike (such as `G` or `C`) appears at position $k$ with candidate set $C \subseteq \mathbb{Z}_{19}$, two distinct candidates $c_1 \neq c_2$ cannot both satisfy the checksum because $w(k)(c_1 - c_2) \not\equiv 0 \pmod{19}$. Any valid resolution via the check digit is **mathematically unique**.

</details>

## Short Base-19 Codes and Bijective Scrambling

When a full 128-bit UUID is unnecessary, **UUID-19** supports fixed-length integer codes (`encodeInt19` / `decodeInt19`) using the exact same cross-script alphabet (`XTPMKHEBA9876543210`), lookalike normalization, and Modulo-19 check-digit protection.

### Capacity and Use Cases by Length

With 1 check character reserved at the end, you can choose the exact code length that fits your ID space:

| Total Length | Payload Chars | Distinct Values ($19^n$) | Bit Equivalent                        | Best Use Cases                                           |
|:-------------|:--------------|:-------------------------|:--------------------------------------|:---------------------------------------------------------|
| **5 chars**  | 4 + 1 check   | **130,321**              | ~17 bits (`uint16` + spare)           | Short session tokens, table numbers, small batches       |
| **6 chars**  | 5 + 1 check   | **2,476,099**            | ~21.2 bits                            | Event tickets, promo/coupon codes, local order IDs       |
| **7 chars**  | 6 + 1 check   | **47,045,881**           | **~25.5 bits** (`uint24` + spare)     | **Support tickets, parcel labels, user invite codes**    |
| **8 chars**  | 7 + 1 check   | **893,871,739**          | ~29.7 bits                            | High-volume orders, public record IDs (nearly 1 billion) |
| **12 chars** | 11 + 1 check  | **1.16 × 10¹⁴**          | **~46.7 bits** (~48-bit IDs)          | Database `BIGINT` or Snowflake-style IDs                 |
| **16 chars** | 15 + 1 check  | **1.51 × 10¹⁹**          | **~63.7 bits** (`uint64` minus 1 bit) | Full 64-bit unsigned integers                            |

### Bijective Scrambling for Sequential IDs

Encoding sequential database IDs (`1, 2, 3...`) directly produces codes with leading padding characters (`XXXXXTX`, `XXXXXTE`, `XXXXXTP`). To spread sequential integers evenly across all character positions—while guaranteeing **zero collisions**—pair `encodeInt19` with `createScrambler19`:

```javascript
import {
  encodeInt19,
  decodeInt19,
  createScrambler19,
  generateScramblerParams,
} from './uuid19.js';

// 1. Generate secret parameters once and store them in environment variables
const params = generateScramblerParams(7);
// => { length: 7, multiplier: 29075881n, offset: 1357912n }

// 2. Initialize the reversible 1-to-1 scrambler
const scrambler = createScrambler19(params);

// 3. Scramble and encode sequential IDs
const code1 = encodeInt19(scrambler.scramble(1n), 7); // => '4H8E2K9'
const code2 = encodeInt19(scrambler.scramble(2n), 7); // => 'M1P7A5T'

// 4. Decode and unscramble back to the original ID
const originalId = scrambler.unscramble(decodeInt19(code1)); // => 1n
```

> **Security Note:** A linear congruential scrambler is an **obfuscator**, not a cryptographic cipher. It prevents casual enumeration and hides database row counts, but an observer with multiple consecutive codes can solve for the multiplier and offset. For high-security bearer tokens or password reset links, encode a random UUIDv4 with `encodeUUID19` instead.

<details>
<summary><strong>Mathematical Proof of Bijective Scrambling</strong></summary>

Let $k = \text{length} - 1 \ge 1$ be the number of payload characters, and define the modulus $M = 19^k$ over the domain $\mathbb{Z}_M = \{0, 1, \dots, M - 1\}$.

Given a multiplier $a \in \mathbb{Z}_M$ and offset $b \in \mathbb{Z}_M$, define the forward scrambling function $f: \mathbb{Z}_M \to \mathbb{Z}_M$:

$$
f(x) = (a \cdot x + b) \bmod M
$$

#### 1. Coprimality Condition ($\gcd(a, M) = 1$)
Because **$19$ is a prime number**, the prime factorization of $M = 19^k$ consists solely of the prime factor $19$. Its only positive divisors are $\{1, 19, 19^2, \dots, 19^k\}$. Therefore, $\gcd(a, M) = 1$ if and only if $a \not\equiv 0 \pmod{19}$. `createScrambler19` enforces $a \neq 0$ and $a \bmod 19 \neq 0$, guaranteeing $\gcd(a, M) = 1$.

#### 2. Existence of the Modular Inverse
By **Bézout's Identity**, since $\gcd(a, M) = 1$, there exists a unique modular multiplicative inverse $a^{-1} \in \mathbb{Z}_M$ (computed via the Extended Euclidean Algorithm) such that:

$$
a \cdot a^{-1} \equiv 1 \pmod M
$$

Define the unscrambling function $g: \mathbb{Z}_M \to \mathbb{Z}_M$:

$$
g(y) = \big((y - b) \cdot a^{-1}\big) \bmod M
$$

#### 3. Proof of Two-Sided Inverse (Bijection)
* **Injectivity (Zero Collisions):** For all $x \in \mathbb{Z}_M$:
  $$
  g(f(x)) \equiv \big((a \cdot x + b - b) \cdot a^{-1}\big) \equiv (a \cdot a^{-1}) \cdot x \equiv 1 \cdot x \equiv x \pmod M
  $$
  Because $x \in \{0, \dots, M - 1\}$, $g(f(x)) = x$ holds identically. Thus $f(x_1) = f(x_2) \implies x_1 = x_2$.

* **Surjectivity (Full Domain Coverage):** For all $y \in \mathbb{Z}_M$:
  $$
  f(g(y)) \equiv \big(a \cdot (y - b) \cdot a^{-1} + b\big) \equiv (a \cdot a^{-1})(y - b) + b \equiv y \pmod M
  $$
  Every value $y \in \mathbb{Z}_M$ is reached by a unique input $x = g(y)$, proving that $f$ is a strict **bijection** (a 1-to-1 permutation of $\{0, 1, \dots, 19^k - 1\}$).

</details>

