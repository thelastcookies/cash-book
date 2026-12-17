<script setup lang="ts">
const props = defineProps<{
  show: boolean;
  content?: string;
}>();

const emit = defineEmits<{
  'update:show': [value: boolean];
  confirm: [text: string];
}>();

const editingText = ref('');

// 面板每次打开时用初始内容重置输入框
watch(() => props.show, (show) => {
  if (show) {
    editingText.value = props.content ?? '';
  }
});

const onUpdateShow = (value: boolean) => {
  emit('update:show', value);
};

const onConfirm = () => {
  const text = editingText.value.trim();
  if (!text) {
    showToast('请输入条目内容');
    return;
  }
  emit('confirm', text);
};
</script>

<template>
  <van-popup :show="show" position="bottom" round @update:show="onUpdateShow">
    <div class="flex items-center justify-between px-4 py-3">
      <span class="text-16px font-600">编辑条目</span>
      <span class="cursor-pointer text-#1989fa" @click="onConfirm">确定</span>
    </div>
    <div class="px-4 pb-4">
      <van-field v-model="editingText" placeholder="请输入条目内容" clearable />
    </div>
  </van-popup>
</template>

<style scoped>

</style>
