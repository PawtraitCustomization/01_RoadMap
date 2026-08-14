<template>
  <view class="summary-page">
    <view class="header-card">
      <view>
        <text class="page-title">乘车大表</text>
        <text class="page-subtitle">
          第 {{ activityStore.currentDayNumber }} 天 | {{ currentSchedule?.date || '未选择日期' }}
        </text>
      </view>
      <button class="primary-btn" @click="copyMainFleetWorkforce">
        一键复制主车队行程表
      </button>
    </view>

    <view v-if="currentSchedule" class="content-area">
      <view class="section-card">
        <view class="section-header main">
          <view>
            <text class="section-title">主车队总览</text>
            <text class="section-desc">展示主车队车辆、乘员与公共行程动线</text>
          </view>
          <text class="count-tag">{{ mainFleet.length }} 辆</text>
        </view>

        <view class="route-preview">
          <text class="route-label">主车队动线</text>
          <text class="route-text">{{ formatRoutePreview(currentSchedule.main_route) }}</text>
        </view>

        <view v-if="mainFleet.length > 0" class="vehicle-list">
          <view v-for="vehicle in mainFleet" :key="vehicle.vehicle_id" class="vehicle-card">
            <view class="vehicle-header">
              <view class="vehicle-title-wrap">
                <text class="vehicle-title">{{ vehicle.seq_num }}号车</text>
                <text class="vehicle-model">({{ vehicle.model_name || '车型待定' }})</text>
                <text v-if="vehicle.vip_tag" class="vip-tag">{{ vehicle.vip_tag }}</text>
              </view>
            </view>

            <view class="info-block">
              <text class="info-line">负责人：{{ vehicle.captain_name || '未指定' }} {{ vehicle.captain_phone || '无' }}</text>
              <text class="info-line">司机：{{ vehicle.driver_name || '未指定' }} {{ vehicle.driver_phone || '无' }}</text>
            </view>

            <view class="passenger-block">
              <text class="block-label">乘员</text>
              <view v-if="getPassengerNames(vehicle).length > 0" class="passenger-tags">
                <text
                  v-for="(name, passengerIndex) in getPassengerNames(vehicle)"
                  :key="`${vehicle.vehicle_id}_main_${passengerIndex}`"
                  class="passenger-tag"
                >{{ name }}</text>
              </view>
              <text v-else class="empty-text">暂无乘员</text>
            </view>
          </view>
        </view>

        <view v-else class="empty-state">
          <text>暂无主车队车辆</text>
        </view>
      </view>

      <view class="section-card">
        <view class="section-header independent">
          <view>
            <text class="section-title">独立工作车总览</text>
            <text class="section-desc">展示独立工作车车辆、乘员与专属行程动线</text>
          </view>
          <text class="count-tag">{{ independentFleet.length }} 辆</text>
        </view>

        <view v-if="independentFleet.length > 0" class="vehicle-list">
          <view v-for="vehicle in independentFleet" :key="vehicle.vehicle_id" class="vehicle-card independent-card">
            <view class="vehicle-header">
              <view class="vehicle-title-wrap">
                <text class="vehicle-title">{{ vehicle.seq_num }}号车</text>
                <text class="vehicle-model">({{ vehicle.model_name || '车型待定' }})</text>
                <text v-if="vehicle.vip_tag" class="vip-tag independent-tag">{{ vehicle.vip_tag }}</text>
              </view>
              <button class="mini-btn" @click="copyIndependentWorkforce(vehicle)">
                复制本车行程
              </button>
            </view>

            <view class="route-preview inner">
              <text class="route-label">本车专属动线</text>
              <text class="route-text">{{ formatRoutePreview(vehicle.independent_route) }}</text>
            </view>

            <view class="info-block">
              <text class="info-line">负责人：{{ vehicle.captain_name || '未指定' }} {{ vehicle.captain_phone || '无' }}</text>
              <text class="info-line">司机：{{ vehicle.driver_name || '未指定' }} {{ vehicle.driver_phone || '无' }}</text>
            </view>

            <view class="passenger-block">
              <text class="block-label">乘员</text>
              <view v-if="getPassengerNames(vehicle).length > 0" class="passenger-tags">
                <text
                  v-for="(name, passengerIndex) in getPassengerNames(vehicle)"
                  :key="`${vehicle.vehicle_id}_independent_${passengerIndex}`"
                  class="passenger-tag"
                >{{ name }}</text>
              </view>
              <text v-else class="empty-text">暂无乘员</text>
            </view>
          </view>
        </view>

        <view v-else class="empty-state">
          <text>暂无独立工作车</text>
        </view>
      </view>
    </view>

    <view v-else class="empty-state page-empty">
      <text>请先选择或创建一个日程</text>
    </view>

    <text class="system-footer">System Build v2.1.0_release | L-Charged</text>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../store/activityStore.js';
import {
  formatIndependentVehicleWorkforce,
  formatMainFleetWorkforce,
} from '../../common/workforceFormatter.js';

const activityStore = useActivityStore();
const { currentDaySchedule: currentSchedule } = storeToRefs(activityStore);

const sortedFleet = computed(() => {
  const fleet = currentSchedule.value?.fleet || [];
  return [...fleet].sort((a, b) => Number(a.seq_num || 0) - Number(b.seq_num || 0));
});

const mainFleet = computed(() => {
  return sortedFleet.value.filter(vehicle => (vehicle.fleet_group || 'main_fleet') === 'main_fleet');
});

const independentFleet = computed(() => {
  return sortedFleet.value.filter(vehicle => vehicle.fleet_group === 'independent');
});

const getPassengerNames = (vehicle) => {
  const passengerIds = Array.isArray(vehicle.assigned_passenger_ids) ? vehicle.assigned_passenger_ids : [];
  const passengers = currentSchedule.value?.passenger_pool || [];
  return passengerIds.map((passengerId) => {
    const passenger = passengers.find(item => item.passenger_id === passengerId);
    return passenger ? passenger.name : '未知';
  });
};

const formatRoutePreview = (route) => {
  const points = Array.isArray(route?.points) ? route.points.filter(point => point?.name || point?.time) : [];
  if (points.length === 0) return '未规划';
  return points.map((point) => {
    const time = point.time || '时间待定';
    const name = point.name || '地点待定';
    return `[${time}] ${name}`;
  }).join(' -> ');
};

const copyToClipboard = (content) => {
  uni.setClipboardData({
    data: content,
    success: () => {
      uni.showToast({ title: '已复制到剪贴板', icon: 'success', duration: 2000 });
    },
    fail: () => {
      uni.showToast({ title: '复制失败', icon: 'none', duration: 2000 });
    },
  });
};

const copyMainFleetWorkforce = () => {
  if (!currentSchedule.value || mainFleet.value.length === 0) {
    uni.showToast({ title: '暂无主车队车辆', icon: 'none' });
    return;
  }
  copyToClipboard(formatMainFleetWorkforce(currentSchedule.value));
};

const copyIndependentWorkforce = (vehicle) => {
  if (!currentSchedule.value || !vehicle) return;
  copyToClipboard(formatIndependentVehicleWorkforce(vehicle, currentSchedule.value));
};
</script>

<style scoped>
.summary-page {
  min-height: 100vh;
  padding: 14px;
  padding-bottom: 32px;
  background-color: #F8F9FA;
  box-sizing: border-box;
}

.header-card,
.section-card,
.vehicle-card {
  background-color: #FFFFFF;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.header-card {
  padding: 16px;
  margin-bottom: 14px;
  border-left: 4px solid #C8102E;
}

.page-title,
.page-subtitle,
.section-title,
.section-desc,
.route-label,
.route-text,
.vehicle-title,
.vehicle-model,
.info-line,
.block-label,
.empty-text {
  display: block;
}

.page-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.page-subtitle {
  margin-top: 6px;
  font-size: 13px;
  color: #606266;
}

.primary-btn {
  width: 100%;
  height: 46px;
  line-height: 46px;
  margin: 16px 0 0;
  border-radius: 8px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 16px;
  font-weight: bold;
}

.content-area {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-card {
  padding: 14px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 2px solid #EBEEF5;
}

.section-header.main {
  border-bottom-color: #C8102E;
}

.section-header.independent {
  border-bottom-color: #E6A23C;
}

.section-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.section-desc {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.count-tag {
  flex-shrink: 0;
  align-self: flex-start;
  padding: 3px 8px;
  border-radius: 12px;
  background-color: #FDF6EC;
  color: #E6A23C;
  font-size: 12px;
}

.route-preview {
  padding: 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  background-color: #F8F9FA;
  border: 1px solid #EBEEF5;
}

.route-preview.inner {
  margin-top: 12px;
}

.route-label {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: bold;
  color: #C8102E;
}

.route-text {
  font-size: 13px;
  color: #303133;
  line-height: 1.6;
}

.vehicle-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vehicle-card {
  padding: 12px;
  border: 1px solid #EBEEF5;
}

.independent-card {
  border-left: 4px solid #E6A23C;
}

.vehicle-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.vehicle-title-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.vehicle-title {
  font-size: 17px;
  font-weight: bold;
  color: #303133;
}

.vehicle-model {
  font-size: 13px;
  color: #606266;
}

.vip-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background-color: #FDF6EC;
  color: #C8102E;
  font-size: 12px;
}

.independent-tag {
  color: #E6A23C;
}

.mini-btn {
  flex-shrink: 0;
  margin: 0;
  padding: 0 10px;
  height: 30px;
  line-height: 30px;
  border-radius: 15px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 12px;
}

.info-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
  margin-top: 10px;
  border-top: 1px solid #F2F6FC;
  border-bottom: 1px solid #F2F6FC;
}

.info-line {
  font-size: 14px;
  color: #303133;
  line-height: 1.5;
}

.passenger-block {
  padding-top: 10px;
}

.block-label {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: bold;
  color: #909399;
}

.passenger-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.passenger-tag {
  padding: 4px 8px;
  border-radius: 4px;
  background-color: #ECF5FF;
  color: #409EFF;
  font-size: 13px;
}

.empty-text {
  font-size: 13px;
  color: #909399;
}

.empty-state {
  padding: 32px 10px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.page-empty {
  background-color: #FFFFFF;
  border-radius: 10px;
}

.system-footer {
  display: block;
  margin-top: 28px;
  text-align: center;
  font-size: 10px;
  font-weight: normal;
  color: #BFC2CC;
}
</style>
