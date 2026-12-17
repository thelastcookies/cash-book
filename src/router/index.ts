import { createRouter, createWebHistory } from 'vue-router';
import { handleHotUpdate, routes } from 'vue-router/auto-routes';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  /** 路由跳转时滚动到顶部；浏览器前进/后退时恢复离开时的滚动位置 */
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 };
  },
});

if (import.meta.hot) {
  handleHotUpdate(router);
}

export default router;
