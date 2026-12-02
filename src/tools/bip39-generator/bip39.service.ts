import { entropyToMnemonic, mnemonicToEntropy } from '@scure/bip39';

export function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function encodeEntropy(hex: string, words: string[]) {
  if (![32, 40, 48, 56, 64].includes(hex.length) || /[^a-f\d]/i.test(hex)) {
    throw new Error('Use exactly 32, 40, 48, 56 or 64 hexadecimal characters.');
  }
  const bytes = Uint8Array.from(hex.match(/../g)!, pair => Number.parseInt(pair, 16));
  return entropyToMnemonic(bytes, words);
}

export function decodeMnemonic(phrase: string, words: string[]) {
  return bytesToHex(mnemonicToEntropy(phrase, words));
}

export function generateEntropy() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
}
