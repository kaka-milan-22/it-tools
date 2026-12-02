import { wordlist } from '@scure/bip39/wordlists/english';
import { describe, expect, it, vi } from 'vitest';
import { decodeMnemonic, encodeEntropy, generateEntropy } from './bip39.service';
import vectors from './bip39-vectors.json';

// The BIP's linked trezor/python-mnemonic vectors.json covers 128, 192 and 256 bits.
// The 160- and 224-bit fixtures come from osem23/bip39-wordlists-tzur/test-vectors/english.json.
describe('BIP39 public vectors', () => {
  it.each(vectors)('encodes and decodes $entropy', ({ entropy, mnemonic }) => {
    expect(encodeEntropy(entropy, wordlist)).toBe(mnemonic);
    expect(decodeMnemonic(mnemonic, wordlist)).toBe(entropy.toLowerCase());
  });

  it('rejects nonstandard sizes, malformed hex and an invalid checksum', () => {
    for (const input of ['', '00'.repeat(8), '0'.repeat(31), '0'.repeat(34), '0'.repeat(66), 'z'.repeat(32), ` ${'0'.repeat(32)}`, `${'0'.repeat(31)}\n`]) {
      expect(() => encodeEntropy(input, wordlist)).toThrow();
    }
    expect(() => decodeMnemonic(Array(12).fill('abandon').join(' '), wordlist)).toThrow();
  });

  it('requests 128 bits from Web Crypto and preserves the bytes', () => {
    const getRandomValues = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      expect(array).toBeInstanceOf(Uint8Array);
      expect(array?.byteLength).toBe(16);
      return array;
    });
    try {
      expect(generateEntropy()).toBe('00'.repeat(16));
      expect(getRandomValues).toHaveBeenCalledOnce();
    }
    finally {
      getRandomValues.mockRestore();
    }
  });
});
