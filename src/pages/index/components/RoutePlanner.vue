
<template>
  <view class="planner-container">
    <h3 class="section-title">路线时间推算</h3>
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
            <!-- 使用原生 picker 替换 uni-datetime-picker -->
            <picker mode="time" :value="point.time" @change="onTimeChange($event, index)">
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
          <view v-if="index < schedule.route.points.length - 1">
            <text v-if="point.duration" class="duration-text">车程: {{ point.duration }}</text>
          </view>
        </view>
      </view>
    </view>

    <button class="action-button" @click="activityStore.addRoutePoint">+ 添加临时途经点</button>
    <button class="calc-btn" @click="calculateRoute">开始推算行车时间与里程</button>
  </view>
</template>

<script setup>
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../../store/activityStore.js';
import { fetchRouteData } from '../../../common/mapService.js';

const activityStore = useActivityStore();
const { currentDaySchedule: schedule } = storeToRefs(activityStore);

// 确保 schedule 和 route.points 存在
if (schedule.value && !schedule.value.route) {
  schedule.value.route = { points: [] };
}
if (schedule.value && schedule.value.route && !schedule.value.route.points) {
  schedule.value.route.points = [];
}

// 新增：处理原生 picker 的 change 事件
const onTimeChange = (event, index) => {
  activityStore.updateRoutePoint(index, { time: event.detail.value });
};

const calculateRoute = async () => {
  const points = schedule.value.route.points;
  if (!points || points.length < 2) {
    uni.showToast({ title: '请至少输入两个地点', icon: 'none' });
    return;
  }

  uni.showToast({ title: '开始后台计算路线...', icon: 'loading' });

  try {
    const pointNames = points.map(p => p.name).filter(name => name); // 过滤掉无效的地点名称
    if (pointNames.length < 2) {
        uni.showToast({ title: '有效的地点不足两个', icon: 'none' });
        return;
    }

    const routeData = await fetchRouteData(pointNames);

    routeData.forEach((segment, index) => {
      if (segment.duration > 0) {
        const durationInMinutes = Math.ceil(segment.duration / 60);
        activityStore.updateRoutePoint(index, { duration: `${durationInMinutes}分钟` });
      } else {
        // API 计算失败的路段
        activityStore.updateRoutePoint(index, { duration: '计算失败' });
      }
    });
    
    // 确保最后一个点没有耗时
    activityStore.updateRoutePoint(points.length - 1, { duration: null });

    uni.showToast({ title: '路线推算完成', icon: 'success' });

  } catch (error) {
    console.error('路线计算失败:', error);
    uni.showToast({ title: error.message || '路线计算失败', icon: 'none' });
  }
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
.duration-text {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  padding-left: 2px;
}
.calc-btn {
  margin-top: 10px;
  width: 100%;
  background-color: #C8102E;
  color: white;
  font-weight: bold;
}
.action-button {
  margin-top: 15px;
  width: 100%;
  background-color: #f0f0f0;
  color: #333;
  border: 1px solid #ddd;
}
</style>
