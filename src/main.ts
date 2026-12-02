import { createApp } from 'vue';
import { createPinia } from 'pinia';

import { registerSW } from 'virtual:pwa-register';
import shadow from 'vue-shadow-dom';
import { plausible } from './plugins/plausible.plugin';

import 'virtual:uno.css';
import './site.css';

import { naive } from './plugins/naive.plugin';

import App from './App.vue';
import router from './router';
import { i18nPlugin } from './plugins/i18n.plugin';

// Keep the offline download out of the initial interactive render.
window.addEventListener('load', () => {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => registerSW({ immediate: true }), { timeout: 5000 });
  }
  else {
    setTimeout(() => registerSW({ immediate: true }), 500);
  }
}, { once: true });

const app = createApp(App);

app.use(createPinia());
app.use(i18nPlugin);
app.use(router);
app.use(naive);
app.use(plausible);
app.use(shadow);

router.isReady().then(() => app.mount('#app'));
