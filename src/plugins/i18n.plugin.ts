import { get } from '@vueuse/core';
import { type Plugin, watch } from 'vue';
import { type I18nOptions, createI18n } from 'vue-i18n';
import english from '../../locales/en.yml';

const packs = import.meta.glob<{ default: typeof english }>(['../../locales/*.yml', '!../../locales/en.yml']);
const available = Object.keys(packs).map(path => path.split('/').pop()!.replace('.yml', ''));
const messages: I18nOptions['messages'] = { ...Object.fromEntries(available.map(language => [language, {}])), en: english };
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages,
});

const loaded = new Set(['en']);
watch(i18n.global.locale, async (language) => {
  const load = packs[`../../locales/${language}.yml`];
  if (!loaded.has(language) && load) {
    const pack = await load();
    i18n.global.setLocaleMessage(language, pack.default);
    loaded.add(language);
  }
});

export const i18nPlugin: Plugin = {
  install: (app) => {
    app.use(i18n);
  },
};

export const translate = function (localeKey: string) {
  const hasKey = i18n.global.te(localeKey, get(i18n.global.locale));
  return hasKey ? i18n.global.t(localeKey) : localeKey;
};
