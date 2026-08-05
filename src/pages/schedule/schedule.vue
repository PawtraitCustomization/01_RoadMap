<template>
  <view class="schedule-page">
    <view class="portal-card">
      <text class="portal-title">日程计划管理</text>
      <text class="portal-subtitle">Schedule Portal</text>
      <text class="portal-desc">
        后续将在此管理主车队公共时间轴与独立工作车专属时间轴。
      </text>
      <text class="current-day">
        当前活动：{{ currentDaySchedule?.title || '暂无活动' }}
      </text>
    </view>
  </view>
</template>

<script setup>
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../store/activityStore.js';

const activityStore = useActivityStore();
const { currentDaySchedule } = storeToRefs(activityStore);
</script>

<style scoped>
.schedule-page {
  min-height: 100vh;
  padding: 15px;
  background-color: #F8F9FA;
}

.portal-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  background-color: #FFFFFF;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.portal-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.portal-subtitle {
  font-size: 13px;
  color: #C8102E;
  font-weight: bold;
}

.portal-desc,
.current-day {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}
</style>
