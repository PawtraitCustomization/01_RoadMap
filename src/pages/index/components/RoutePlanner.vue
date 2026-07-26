
<template>
  <view class="planner-container">
    <view class="section-title">路线节点安排</view>
    <view class="timeline">
      <view class="timeline-item" v-for="(point, index) in schedule.route.points" :key="index">
        <view class="dot-container">
          <view class="dot"></view>
          <view v-if="index < schedule.route.points.length - 1" class="line"></view>
        </view>

        <view class="content-wrapper">
          <view class="main-content">
            <input 
              class="location-input route-input-base" 
              v-model="point.name" 
              placeholder="输入地点"
            />
            <picker
              mode="time"
              :value="point.time"
              :data-index="index"
              @change="onTimeChange"
            >
              <view class="time-picker route-input-base">
                <text v-if="point.time" class="time-text">{{ point.time }}</text>
                <text v-else class="placeholder-text">选择时间</text>
              </view>
            </picker>
            <button 
              v-if="index !== 0 && index !== schedule.route.points.length - 1" 
              @click="activityStore.removeRoutePoint(index)" 
              class="remove-btn">-</button>
          </view>
        </view>
      </view>
    </view>

    <button class="action-button" @click="activityStore.addRoutePoint">+ 添加临时途经点</button>
  </view>
</template>

<script setup>
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../../store/activityStore.js';


const activityStore = useActivityStore();
const { currentDaySchedule: schedule } = storeToRefs(activityStore);

// 确保 schedule 和 route.points 存在
if (schedule.value && !schedule.value.route) {
  schedule.value.route = { points: [] };
}
if (schedule.value && schedule.value.route && !schedule.value.route.points) {
  schedule.value.route.points = [];
}

const onTimeChange = (event) => {
  const index = Number(event.currentTarget?.dataset?.index);
  const value = event.detail?.value;

  if (Number.isNaN(index) || !value) return;
  activityStore.updateRoutePoint(index, { time: value });
};


</script>

<style scoped>
.planner-container {
  padding: 15px;
  background-color: #fff;
  border-radius: 8px;
}
.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid #E4E7ED;
}
.timeline {
  position: relative;
}
.timeline-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 10px; 
}
.dot-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 10px;
}
.dot {
  width: 12px;
  height: 12px;
  background-color: #C8102E;
  border-radius: 50%;
  z-index: 1;
}
.line {
  width: 2px;
  height: 100%;
  min-height: 40px;
  background-color: #ddd;
}
.content-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.main-content {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 8px;
}

.route-input-base {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 0 10px;
  font-size: 14px;
  height: 38px;
  box-sizing: border-box;
}

.location-input {
  flex: 1;
}

.time-picker {
  flex-shrink: 0; 
  width: 120px; 
  display: flex; /* 让内部 text 居中 */
  align-items: center;
  justify-content: flex-start; /* 从左侧开始显示 */
}

.placeholder-text {
  color: #999; /* 占位符文字颜色 */
}

.time-text {
  color: #303133; /* 已选时间文字颜色 */
}

.remove-btn {
  width: 30px;
  height: 30px;
  background-color: #F56C6C;
  color: white;
  border: none;
  border-radius: 50%;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  line-height: 1;
  flex-shrink: 0;
}
.action-button {
  margin-top: 15px;
  width: 100%;
  background-color: #f0f0f0;
  color: #333;
  border: 1px solid #ddd;
}
</style>
