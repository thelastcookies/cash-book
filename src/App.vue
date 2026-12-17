<script setup lang="ts">
</script>

<template>
  <router-view v-slot="{ Component }">
    <keep-alive :exclude="['detail']">
      <component :is="Component" />
    </keep-alive>
  </router-view>
</template>
