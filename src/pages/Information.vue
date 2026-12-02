<script setup lang="ts">
import pages from '../../content/site-pages.json';

const route = useRoute();
const page = computed(() => pages[route.path.replace(/^\/|\/$/g, '') as keyof typeof pages]);
</script>

<template>
  <main v-if="page" class="site-intro">
    <h1>{{ page[0] }}</h1>
    <p>{{ page[1] }}</p>
  </main>
</template>
