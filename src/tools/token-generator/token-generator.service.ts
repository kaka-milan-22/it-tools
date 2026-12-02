export function createToken({
  withUppercase = true,
  withLowercase = true,
  withNumbers = true,
  withSymbols = false,
  length = 64,
  alphabet,
}: {
  withUppercase?: boolean
  withLowercase?: boolean
  withNumbers?: boolean
  withSymbols?: boolean
  length?: number
  alphabet?: string
}) {
  const allAlphabet = alphabet ?? [
    withUppercase ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '',
    withLowercase ? 'abcdefghijklmnopqrstuvwxyz' : '',
    withNumbers ? '0123456789' : '',
    withSymbols ? '.,;:!?./-"\'#{([-|\\@)]=}*+' : '',
  ].join('');

  const symbols = [...new Set(allAlphabet)];
  if (!symbols.length || !Number.isSafeInteger(length) || length <= 0 || length > 65536) {
    return '';
  }
  // Rejection sampling avoids modulo bias even for custom alphabets.
  const limit = 0x100000000 - (0x100000000 % symbols.length);
  const words = new Uint32Array(64);
  const token: string[] = [];
  while (token.length < length) {
    crypto.getRandomValues(words);
    for (const word of words) {
      if (word < limit) {
        token.push(symbols[word % symbols.length]);
        if (token.length >= length) {
          break;
        }
      }
    }
  }
  return token.join('');
}
