import { createRouter, createWebHistory } from 'vue-router';
import informationPages from '../content/site-pages.json';
import { layouts } from './layouts/index';
import NotFound from './pages/404.page.vue';
import { tools } from './tools';
import { config } from './config';
import { routes as demoRoutes } from './ui/demo/demo.routes';

const toolsRoutes = tools.map(({ path, name, component, ...config }) => ({
  path,
  name,
  component,
  meta: { isTool: true, layout: layouts.toolLayout, name, ...config },
}));
const toolsRedirectRoutes = tools
  .filter(({ redirectFrom }) => redirectFrom && redirectFrom.length > 0)
  .flatMap(
    ({ path, redirectFrom }) => redirectFrom?.map(redirectSource => ({ path: redirectSource, redirect: path })) ?? [],
  );

const router = createRouter({
  history: createWebHistory(config.app.baseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('./pages/Home.page.vue'),
    },
    ...Object.keys(informationPages).map(name => ({
      path: `/${name}`, name, component: () => import('./pages/Information.vue'),
    })),
    ...toolsRoutes,
    ...toolsRedirectRoutes,
    ...(import.meta.env.DEV ? demoRoutes : []),
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
  ],
});

// A route transition replaces the document, including its CSP and third-party realm.
router.beforeEach((to, from) => {
  if (from.matched.length && to.path !== from.path) {
    window.location.assign(router.resolve(to).href);
    return false;
  }
});

export default router;
