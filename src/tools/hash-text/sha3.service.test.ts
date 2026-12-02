import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { HmacSHA3, SHA3 } from 'crypto-js';
import { keccak_512 } from '@noble/hashes/sha3';
import { hmac } from '@noble/hashes/hmac';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import { sha3Digest } from './sha3.service';

describe('SHA3 and legacy Keccak', () => {
  it('matches the FIPS 202 empty-message SHA3-256 digest', () => {
    expect(sha3Digest('SHA3-256', '').toString()).toBe('a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a');
  });
  it('matches NIST HMAC_SHA3-512 sample 1', () => {
    const key = String.fromCharCode(...Array.from({ length: 64 }, (_, i) => i));
    expect(sha3Digest('SHA3-512', 'Sample message for keylen<blocklen', key).toString()).toBe(
      '4efd629d6c71bf86162658f29943b1c308ce27cdfa6db0d9c3ce81763f9cbce5f7ebe9868031db1a8f8eb7b6b95e5c5e3f657a8996c86a2f6527e307f0213196',
    );
  });
  it.each(['SHA3-224', 'SHA3-256', 'SHA3-384', 'SHA3-512'] as const)('matches OpenSSL for %s', (name) => {
    for (const text of ['', '例🔑', 'abc'.repeat(100)]) {
      expect(sha3Digest(name, text).toString()).toBe(createHash(name.toLowerCase()).update(text).digest('hex'));
      for (const key of ['', '公开'.repeat(80)]) {
        expect(sha3Digest(name, text, key).toString()).toBe(createHmac(name.toLowerCase(), key).update(text).digest('hex'));
      }
    }
  });
  it('identifies historical CryptoJS outputs as Keccak-512', () => {
    expect(SHA3('abc').toString()).toBe(bytesToHex(keccak_512(utf8ToBytes('abc'))));
    expect(HmacSHA3('abc', 'test').toString()).toBe(bytesToHex(hmac(keccak_512, utf8ToBytes('test'), utf8ToBytes('abc'))));
  });
});
