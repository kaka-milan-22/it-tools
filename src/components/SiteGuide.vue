<script lang="ts">
import { referenceScriptsAllowed, watchReferenceDrafts } from '@/referencePrivacy';

const canLoadScripts = referenceScriptsAllowed();
const prerenderedGuide = document.getElementById('site-guide');
</script>

<script setup lang="ts">
const guide = prerenderedGuide;
const host = ref<HTMLElement>();
onMounted(() => {
  if (!guide || !host.value) {
    return;
  }
  host.value.append(guide);
  const token = guide.dataset.beacon;
  if (canLoadScripts && token) {
    watchReferenceDrafts();
    const beacon = document.createElement('script');
    beacon.async = true;
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.dataset.cfBeacon = JSON.stringify({ token, spa: false });
    document.head.append(beacon);
  }
});
</script>

<template>
  <div ref="host" />
</template>
