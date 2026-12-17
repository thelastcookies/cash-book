<script setup lang="ts">
const props = defineProps<{
  show: boolean;
  content?: number;
}>();

const emit = defineEmits<{
  'update:show': [value: boolean];
  confirm: [amount: number];
}>();

const editingAmount = ref('');

// 面板每次打开时用初始金额重置输入框
watch(() => props.show, (show) => {
  if (show) {
    editingAmount.value = props.content === undefined ? '' : String(props.content);
  }
});

const onUpdateShow = (value: boolean) => {
  emit('update:show', value);
};

const onConfirm = () => {
  const amount = Number(editingAmount.value);
  if (!editingAmount.value.trim() || isNaN(amount) || amount < 0) {
    showToast('请输入有效金额');
    return;
  }
  emit('confirm', amount);
};
</script>

<template>
  <van-popup :show="show" position="bottom" round @update:show="onUpdateShow">
    <div class="flex items-center justify-between px-4 py-3">
      <span class="text-16px font-600">编辑金额</span>
      <span class="cursor-pointer text-#1989fa" @click="onConfirm">确定</span>
    </div>
    <div class="px-4 pb-4">
      <van-field v-model="editingAmount" type="number" placeholder="请输入金额" clearable />
    </div>
  </van-popup>
</template>

<style scoped>

</style>
