
<template>
  <view class="action-bar-container">
    <button class="action-btn" @click="handleNextDay">下一天</button>
    <button class="action-btn primary" @click="handleGenerateSummary">生成当日安排</button>
  </view>
</template>

<script setup>
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();

const handleNextDay = () => {
  uni.showModal({
    title: '进入下一天',
    content: '确定要保存当前排班并开始下一天的安排吗？',
    success: (res) => {
      if (res.confirm) {
        uni.vibrateShort();
        activityStore.goToNextDay();
      }
    },
  });
};

const handleGenerateSummary = () => {
  // TODO: 在阶段三，这里需要整合所有日期的数据
  uni.vibrateShort();
  uni.switchTab({
    url: '/pages/summary/summary' // 跳转到总表页面
  });
};
</script>

<style scoped>
.action-bar-container {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background-color: #fff;
  padding: 10px;
  padding-bottom: calc(10px + constant(safe-area-inset-bottom));
  padding-bottom: calc(10px + env(safe-area-inset-bottom));
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
  z-index: 100;
}
.action-btn {
  flex: 1;
  margin: 0 5px;
  font-size: 16px;
}
.primary {
  background-color: #C8102E;
  color: white;
}
</style>
