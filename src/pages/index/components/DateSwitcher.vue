
<template>
  <view class="date-switcher-container">
    <button class="arrow-btn" @click="activityStore.goToPrevDay" :disabled="activityStore.state.currentDayIndex === 0">前一天</button>
    <view class="date-display">
      <picker mode="date" :value="currentSchedule.date" @change="onDateChange">
        <view class="date-picker-content">
          <text class="day-label">当前编排：第 {{ activityStore.currentDayNumber }} 天</text>
          <text class="date-text">{{ currentSchedule.date }}</text>
        </view>
      </picker>
    </view>
    <button class="arrow-btn" @click="activityStore.goToNextDay">后一天</button>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();
const currentSchedule = computed(() => activityStore.currentDaySchedule);

const onDateChange = (e) => {
  const newDate = e.detail.value;
  // 日期选择后，直接调用 store action 查找或创建新行程，不再弹出任何干扰提示
  activityStore.findOrCreateScheduleByDate(newDate);
};
</script>

<style scoped>
.date-switcher-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #fff;
  padding: 10px 5px;
  border-radius: 8px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}
.arrow-btn {
  font-size: 14px;
  width: auto;
  padding: 0 15px;
  margin: 0;
  background-color: #f5f5f5;
  height: 40px;
  line-height: 40px;
}
.arrow-btn[disabled] {
  color: #c0c4cc;
  background-color: #f5f5f5;
}
.date-display {
  text-align: center;
}
.date-picker-content {
    padding: 0 10px;
}
.day-label {
  display: block;
  font-size: 12px;
  color: #909399;
}
.date-text {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}
</style>
