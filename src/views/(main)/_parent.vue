<script setup lang="ts">
const route = useRoute();
const router = useRouter();

const tabs = [
  { title: '记账', path: '/' },
  { title: '查询', path: '/query' },
  { title: '分析', path: '/analysis' },
  { title: '我', path: '/me' },
];

const activePath = computed(() => route.path);

const onClickTab = (item: { name: string | number }) => {
  router.push(String(item.name));
};
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="shrink-0 bg-white pt-[env(safe-area-inset-top)]">
      <van-tabs :active="activePath" @click-tab="onClickTab">
        <van-tab v-for="tab in tabs" :key="tab.path" :title="tab.title" :name="tab.path" />
      </van-tabs>
    </header>
    <main class="relative flex-1 min-h-0 overflow-hidden">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>
  </div>
</template>
