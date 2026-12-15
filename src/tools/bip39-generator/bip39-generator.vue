<script setup lang="ts">
import { wordlist as english } from '@scure/bip39/wordlists/english';
import { wordlist as simplified_chinese } from '@scure/bip39/wordlists/simplified-chinese';
import { wordlist as traditional_chinese } from '@scure/bip39/wordlists/traditional-chinese';
import { wordlist as czech } from '@scure/bip39/wordlists/czech';
import { wordlist as french } from '@scure/bip39/wordlists/french';
import { wordlist as italian } from '@scure/bip39/wordlists/italian';
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese';
import { wordlist as korean } from '@scure/bip39/wordlists/korean';
import { wordlist as portuguese } from '@scure/bip39/wordlists/portuguese';
import { wordlist as spanish } from '@scure/bip39/wordlists/spanish';
import { Copy, Refresh } from '@vicons/tabler';
import { decodeMnemonic, encodeEntropy, generateEntropy } from './bip39.service';
import { useCopy } from '@/composable/copy';

const languages = {
  'English': english,
  'Chinese simplified': simplified_chinese,
  'Chinese traditional': traditional_chinese,
  'Czech': czech,
  'French': french,
  'Italian': italian,
  'Japanese': japanese,
  'Korean': korean,
  'Portuguese': portuguese,
  'Spanish': spanish,
};
const language = ref<keyof typeof languages>('English');
const entropy = ref('');
const passphrase = ref('');
const entropyError = ref('');
const mnemonicError = ref('');

function setEntropy(value: string) {
  entropy.value = value;
  passphrase.value = '';
  mnemonicError.value = '';
  entropyError.value = '';
  if (value) {
    try {
      passphrase.value = encodeEntropy(value, languages[language.value]);
    }
    catch {
      entropyError.value = 'Use exactly 32, 40, 48, 56 or 64 hexadecimal characters.';
    }
  }
}

function setMnemonic(value: string) {
  passphrase.value = value;
  entropy.value = '';
  entropyError.value = '';
  mnemonicError.value = '';
  if (value) {
    try {
      entropy.value = decodeMnemonic(value, languages[language.value]);
    }
    catch {
      mnemonicError.value = 'Invalid word, word count or BIP39 checksum for this language.';
    }
  }
}

function refreshEntropy() {
  try {
    setEntropy(generateEntropy());
  }
  catch {
    setEntropy('');
    entropyError.value = 'Secure browser randomness is unavailable.';
  }
}

watch(language, () => {
  if (entropy.value) {
    setEntropy(entropy.value);
  }
  else {
    setMnemonic(passphrase.value);
  }
});
refreshEntropy();
const { copy: copyEntropy } = useCopy({ source: entropy, text: 'Entropy copied to the clipboard' });
const { copy: copyPassphrase } = useCopy({ source: passphrase, text: 'Mnemonic copied to the clipboard' });
</script>

<template>
  <div>
    <p><strong>Test data only.</strong> Never enter a real recovery phrase or use these words to secure funds. Anyone with your recovery material may gain access to your wallet.</p>
    <n-grid cols="3" x-gap="12">
      <n-gi span="1">
        <c-select
          v-model:value="language"
          searchable
          label="Language:"
          :options="Object.keys(languages)"
        />
      </n-gi>
      <n-gi span="2">
        <n-form-item
          label="Entropy (hex):"
          :feedback="entropyError"
          :validation-status="entropyError ? 'error' : undefined"
        >
          <n-input-group>
            <c-input-text :value="entropy" raw-text placeholder="Your string..." @update:value="setEntropy" />

            <c-button @click="refreshEntropy()">
              <n-icon size="22">
                <Refresh />
              </n-icon>
            </c-button>
            <c-button :disabled="!entropy || !passphrase || !!entropyError || !!mnemonicError" @click="copyEntropy()">
              <n-icon size="22">
                <Copy />
              </n-icon>
            </c-button>
          </n-input-group>
        </n-form-item>
      </n-gi>
    </n-grid>
    <n-form-item
      label="Mnemonic:"
      :feedback="mnemonicError"
      :validation-status="mnemonicError ? 'error' : undefined"
    >
      <n-input-group>
        <c-input-text :value="passphrase" placeholder="Your mnemonic..." raw-text @update:value="setMnemonic" />

        <c-button :disabled="!entropy || !passphrase || !!entropyError || !!mnemonicError" @click="copyPassphrase()">
          <n-icon size="22" :component="Copy" />
        </c-button>
      </n-input-group>
    </n-form-item>
    <p>
      Earlier versions accepted short entropy and could display nonstandard phrases.
      Wallets may reject those phrases. Keep original backups. Changing, padding or translating
      a phrase can select a different wallet. This tool cannot establish wallet recovery.
    </p>
  </div>
</template>
