import { hmac } from '@noble/hashes/hmac';
import { sha3_224, sha3_256, sha3_384, sha3_512 } from '@noble/hashes/sha3';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import { enc } from 'crypto-js';

export const sha3Algorithms = {
  'SHA3-224': sha3_224,
  'SHA3-256': sha3_256,
  'SHA3-384': sha3_384,
  'SHA3-512': sha3_512,
};

export type Sha3Algorithm = keyof typeof sha3Algorithms;

export function isSha3Algorithm(name: string): name is Sha3Algorithm {
  return Object.prototype.hasOwnProperty.call(sha3Algorithms, name);
}

export function sha3Digest(name: Sha3Algorithm, text: string, key?: string) {
  const hash = sha3Algorithms[name];
  const message = utf8ToBytes(text);
  const bytes = key === undefined ? hash(message) : hmac(hash, utf8ToBytes(key), message);
  return enc.Hex.parse(bytesToHex(bytes));
}
