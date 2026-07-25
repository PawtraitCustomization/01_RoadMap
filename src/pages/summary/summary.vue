
<template>
  <view class="summary-container">
    <!-- 新增的工单预览面板 -->
    <view class="workforce-preview-panel">
      <text class="preview-content">{{ fullWorkforceText }}</text>
    </view>

    <!-- 复制按钮移动到面板下方 -->
    <view class="action-bar">
      <button class="primary-btn" @click="copyAllWorkforce">
        一键复制全车行程排班表
      </button>
    </view>

    <!-- 原有的车辆详情列表 -->
    <view v-if="activityStore.currentDaySchedule" class="day-summary">
      <h3 class="day-title">
        第 {{ activityStore.currentDayNumber }} 天 | {{ activityStore.currentDaySchedule.date }}
      </h3>

      <view v-if="activityStore.currentDaySchedule.fleet.length > 0">
        <view v-for="vehicle in activityStore.currentDaySchedule.fleet" :key="vehicle.vehicle_id" class="vehicle-card">
          <view class="vehicle-header">
            <view class="vehicle-title">
              <text class="seq-num">{{ vehicle.seq_num }}号车</text>
              <text class="model-name">({{ vehicle.model_name }})</text>
              <text v-if="vehicle.vip_tag" class="vip-tag">{{ vehicle.vip_tag }}</text>
            </view>
            <button class="mini-btn" @click="copySingleWorkforce(vehicle)">
              复制本车
            </button>
          </view>

          <view class="info-grid">
            <view class="info-item">
              <text class="label">随车负责人:</text>
              <text class="value">{{ vehicle.captain_name || '-' }}</text>
            </view>
            <view class="info-item">
              <text class="label">联系电话:</text>
              <text class="value">{{ vehicle.captain_phone || '-' }}</text>
            </view>
            <view class="info-item">
              <text class="label">司机师傅:</text>
              <text class="value">{{ vehicle.driver_name || '-' }}</text>
            </view>
            <view class="info-item">
              <text class="label">联系电话:</text>
              <text class="value">{{ vehicle.driver_phone || '-' }}</text>
            </view>
          </view>

          <view class="passenger-section">
            <text class="label">本车乘员:</text>
            <view v-if="vehicle.assigned_passenger_ids.length > 0" class="passenger-tags">
              <text v-for="passengerId in vehicle.assigned_passenger_ids" :key="passengerId" class="passenger-tag">
                {{ getPassengerName(activityStore.currentDaySchedule, passengerId) }}
              </text>
            </view>
            <view v-else>
              <text class="no-passenger">暂无乘客</text>
            </view>
          </view>
        </view>
      </view>
      <view v-else class="no-data">
        <text>本日无车辆安排</text>
      </view>
    </view>
    <view v-else class="no-data">
      <text>请先选择或创建一个日程</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useActivityStore } from '../../store/activityStore.js';
import { formatAllVehiclesWorkforce, formatSingleVehicleWorkforce } from '../../common/workforceFormatter.js';

const activityStore = useActivityStore();

// 计算属性，用于生成并缓存总览文本
const fullWorkforceText = computed(() => {
  const schedule = activityStore.currentDaySchedule;
  if (!schedule || !schedule.fleet || schedule.fleet.length === 0) {
    return '暂无车辆安排，无法生成排班表。';
  }
  return formatAllVehiclesWorkforce(schedule);
});

const getPassengerName = (schedule, passengerId) => {
  if (!schedule || !schedule.passenger_pool) return '未知';
  const passenger = schedule.passenger_pool.find(p => p.passenger_id === passengerId);
  return passenger ? passenger.name : '未知';
};

const copyToClipboard = (content) => {
  uni.setClipboardData({
    data: content,
    success: () => {
      uni.showToast({
        title: '已复制到剪贴板',
        icon: 'success',
        duration: 2000
      });
    },
    fail: () => {
      uni.showToast({
        title: '复制失败',
        icon: 'none',
        duration: 2000
      });
    }
  });
};

// 修改 copyAllWorkforce 以使用计算属性
const copyAllWorkforce = () => {
  const schedule = activityStore.currentDaySchedule;
  if (!schedule || !schedule.fleet || schedule.fleet.length === 0) {
    uni.showToast({ title: '没有车辆可复制', icon: 'none' });
    return;
  }
  copyToClipboard(fullWorkforceText.value);
};

// 修改 copySingleWorkforce 以移除多余的参数
const copySingleWorkforce = (vehicle) => {
  const schedule = activityStore.currentDaySchedule;
  if (!schedule) return;
  const formattedText = formatSingleVehicleWorkforce(vehicle, schedule);
  copyToClipboard(formattedText);
};
</script>

<style scoped>
.summary-container {
  padding: 15px;
  background-color: #F8F9FA;
  min-height: 100vh;
}

/* 新增预览面板样式 */
.workforce-preview-panel {
  background-color: #FFFFFF;
  border: 1px solid #E4E7ED;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.preview-content {
  font-family: monospace;
  font-size: 12px;
  color: #606266;
  white-space: pre-wrap; /* 保持换行和空格 */
  word-wrap: break-word;
  display: block; /* 使其表现得像一个块级元素 */
}

.action-bar {
  margin-bottom: 20px;
}

.primary-btn {
  width: 100%;
  background-color: #C8102E;
  color: white;
  font-weight: bold;
  border-radius: 8px;
  padding: 12px 0;
  font-size: 16px;
}
.primary-btn:active {
  background-color: #A00A24;
}

.day-summary {
  background-color: #fff;
  border-radius: 8px;
  padding: 15px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

.day-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  padding-bottom: 10px;
  margin-bottom: 15px;
  border-bottom: 2px solid #C8102E;
}

.vehicle-card {
  background-color: #FFFFFF;
  border-radius: 6px;
  border: 1px solid #E4E7ED;
  margin-bottom: 15px;
  padding: 12px;
  transition: all 0.3s;
}

.vehicle-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #F2F6FC;
}

.vehicle-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.seq-num {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.model-name {
  font-size: 14px;
  color: #606266;
}

.vip-tag {
  background-color: #FDF6EC;
  color: #E6A23C;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
}

.mini-btn {
  background-color: #409EFF;
  color: white;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 15px;
  line-height: 1.5;
  margin: 0;
}
.mini-btn:active {
  background-color: #337ECC;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 12px 0;
}

.info-item {
  display: flex;
  flex-direction: column;
}

.label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 2px;
}

.value {
  font-size: 14px;
  color: #303133;
}

.passenger-section {
  padding-top: 10px;
  border-top: 1px solid #F2F6FC;
}

.passenger-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.passenger-tag {
  background-color: #ECF5FF;
  color: #409EFF;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 14px;
}

.no-passenger {
  color: #909399;
  font-size: 14px;
  margin-top: 8px;
}

.no-data {
  color: #909399;
  text-align: center;
  padding: 40px 0;
  font-size: 14px;
}
</style>
