import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { encodeInt19, createScrambler19 } from './uuid19.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI_PATH = join(__dirname, 'cli.js');

/**
 * Helper to execute cli.js with arguments, optional env vars, and optional stdin.
 */
function runCLI(args = [], { env = {}, input } = {}) {
    return execFileSync(process.execPath, [CLI_PATH, ...args], {
        encoding: 'utf8',
        input,
        env: { ...process.env, ...env },
    }).trim();
}

/**
 * Helper to assert that a CLI invocation exits with a non-zero status and matches output.
 */
function assertCLIFails(args, expectedOutputRegex, { env = {}, input } = {}) {
    assert.throws(
        () => runCLI(args, { env, input }),
        (err) => {
            assert.notEqual(err.status, 0);
            if (expectedOutputRegex) {
                const combinedOutput = `${err.stderr || ''}${err.stdout || ''}`;
                assert.match(combinedOutput, expectedOutputRegex);
            }
            return true;
        }
    );
}

describe('UUID-19 CLI', () => {
    const sampleUUID = '550e8400-e29b-41d4-a716-446655440000';

    it('generates, validates, and decodes UUID-19 strings', () => {
        const generated = runCLI();
        assert.equal(generated.length, 36);

        assert.equal(runCLI(['validate', generated]), 'valid');
        const decoded = runCLI(['decode', generated]);
        assert.match(decoded, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('supports formatting options and shorthand UUID auto-detection', () => {
        const quad = runCLI(['encode', sampleUUID, '--format', 'quad']);
        assert.equal(quad.length, 39);

        // Shorthand encode (UUID -> UUID-19) and shorthand decode (UUID-19 -> UUID)
        const encodedShorthand = runCLI([sampleUUID]);
        assert.equal(runCLI([encodedShorthand]), sampleUUID);
    });

    it('supports piped input via stdin', () => {
        const encoded = runCLI(['encode'], { input: `${sampleUUID}\n` });
        const decoded = runCLI(['decode'], { input: `${encoded}\n` });
        assert.equal(decoded, sampleUUID);
    });

    it('scrambles and descrambles short integer codes via CLI flags', () => {
        const code = runCLI(['42', '--scramble']);
        assert.equal(code.length, 7);
        assert.equal(runCLI(['validate-int', code]), 'valid');

        // Unscrambled decode should NOT equal 42
        assert.notEqual(runCLI(['decode-int', code]), '42');

        // Explicit --descramble recovers 42
        assert.equal(runCLI([code, '--descramble']), '42');
        assert.equal(runCLI(['decode-int', code, '--descramble']), '42');
    });

    it('accurately descrambles all-digit (0-9 only) Base-19 codes without confusing them for raw integers', () => {
        const scrambler = createScrambler19({ length: 7 });

        // Find an input ID whose scrambled Base-19 output consists purely of digits 0-9
        let targetId = null;
        let allDigitCode = null;

        for (let i = 0n; i < 50000n; i++) {
            const candidate = encodeInt19(scrambler.scramble(i), 7);
            if (/^\d{7}$/.test(candidate)) {
                targetId = i.toString();
                allDigitCode = candidate;
                break;
            }
        }

        assert.ok(allDigitCode, 'Expected to find an all-digit scrambled 7-char code');

        // 1. Passing the all-digit code with --descramble must recover the original ID
        assert.equal(runCLI([allDigitCode, '--descramble']), targetId);

        // 2. Passing that same 7-digit number with --scramble must treat it as a raw integer to encode
        const reEncoded = runCLI([allDigitCode, '--scramble']);
        assert.equal(runCLI([reEncoded, '--descramble']), allDigitCode);
    });

    it('loads scrambler parameters from environment variables (including trailing n)', () => {
        const envOutput = runCLI(['scrambler-params', '--length', '9']);
        const envVars = Object.fromEntries(
            envOutput.split('\n').map((line) => line.split('='))
        );

        assert.equal(envVars.UUID19_SCRAMBLER_LENGTH, '9');
        assert.ok(envVars.UUID19_SCRAMBLER_MULTIPLIER.endsWith('n'));
        assert.ok(envVars.UUID19_SCRAMBLER_OFFSET.endsWith('n'));

        // Encode and descramble using only the environment variables
        const scrambledCode = runCLI(['123456', '--scramble'], { env: envVars });
        assert.equal(scrambledCode.length, 9);

        const recovered = runCLI([scrambledCode, '--descramble'], { env: envVars });
        assert.equal(recovered, '123456');

        // Without those environment variables, default parameters must NOT recover 123456
        assert.notEqual(runCLI([scrambledCode, '--descramble']), '123456');
    });

    it('supports --json output on scrambler-params', () => {
        const rawJson = runCLI(['scrambler-params', '--length', '8', '--json']);
        const parsed = JSON.parse(rawJson);

        assert.equal(parsed.length, 8);
        assert.match(parsed.multiplier, /^\d+$/);
        assert.match(parsed.offset, /^\d+$/);
    });

    it('rejects conflicting flags and invalid inputs with non-zero exit codes', () => {
        assertCLIFails(['42', '--scramble', '--descramble'], /Cannot specify both/);
        assertCLIFails(['validate', 'INVALID-UUID-19-STRING'], /invalid/);
        assertCLIFails(['validate-int', 'XXXXXXT'], /invalid/);
    });
});
