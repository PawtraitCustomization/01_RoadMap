
<template>
  <view class="form-container">
    <h3 class="section-title">基础信息</h3>
    
    <view class="form-item">
      <text class="label">活动名称</text>
      <input class="input-field" v-model="schedule.title" placeholder="请输入活动主题" @blur="handleTitleBlur" />
    </view>

    <view class="form-item">
      <text class="label">航班</text>
      <input class="input-field" v-model="schedule.flight_info.arrival_flight" placeholder="例如：CA1234" />
    </view>

    <view class="form-item">
      <text class="label">抵离机场时间</text>
      <picker mode="time" :value="schedule.flight_info.arrival_time" @change="onTimeChange">
        <view class="picker-placeholder">{{ schedule.flight_info.arrival_time || '请选择时间' }}</view>
      </picker>
    </view>

    <view class="form-item calculated-time-item" v-if="firstLegDepartureTime">
      <text class="label calculated-label">预计出发时间</text>
      <view class="calculated-time-display">
        <text class="time-text">{{ firstLegDepartureTime }}</text>
        <text class="buffer-notice"> (预设20分钟办手续)</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, toRaw } from 'vue';
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();
const schedule = computed(() => activityStore.currentDaySchedule);

const onTimeChange = (e) => {
  schedule.value.flight_info.arrival_time = e.detail.value;
};

const handleTitleBlur = async () => {
  const currentTitle = schedule.value.title;
  const currentDate = schedule.value.date;

  // 只有当标题不为空且日程中包含多个日程时才执行查找
  if (!currentTitle || activityStore.state.schedules.length <= 1) {
    return;
  }

  // 使用 toRaw 获取原始对象数组，避免在代理上操作
  const rawSchedules = toRaw(activityStore.state.schedules);
  const match = rawSchedules.find(s => s.date !== currentDate && s.title === currentTitle);

  if (match) {
    try {
      const res = await uni.showModal({
        title: '检测到同名活动',
        content: `是否从 ${match.date} 的活动中复制车队与人员安排？`,
        confirmText: '确认复制',
        cancelText: '取消',
      });

      if (res.confirm) {
        activityStore.findAndCopyConfigs(match);
        uni.showToast({ title: '配置已复制', icon: 'success' });
      }
    } catch (error) {
      // modal调用失败或用户取消，静默处理
    }
  }
};

const firstLegDepartureTime = computed(() => {
  if (!schedule.value) return '';
  const arrivalTime = schedule.value.flight_info.arrival_time;
  const arrivalDate = schedule.value.date;
  if (!arrivalTime || !arrivalDate) return '';

  try {
    const [hours, minutes] = arrivalTime.split(':');
    const fullArrivalDate = new Date(`${arrivalDate}T${hours}:${minutes}:00`);
    
    const departureDate = new Date(fullArrivalDate.getTime() + 20 * 60 * 1000);

    const depHours = departureDate.getHours().toString().padStart(2, '0');
    const depMinutes = departureDate.getMinutes().toString().padStart(2, '0');

    return `${depHours}:${depMinutes}`;
  } catch (e) {
    console.error("时间格式化失败: ", e);
    return '时间计算错误';
  }
});
</script>

<style scoped>
/* 统一的 Section Title 样式 */
.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid #E4E7ED;
}

.form-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  min-height: 36px;
}
.label {
  width: 100px;
  font-size: 14px;
  color: #606266;
}
.input-field, .picker-placeholder {
  flex: 1;
  font-size: 14px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 5px 10px;
  background-color: #fff;
}
.calculated-time-item {
  background-color: #f0f9eb;
  border-left: 3px solid #67c23a;
  padding: 8px 12px;
  border-radius: 4px;
}
.calculated-label {
  font-weight: bold;
}
.calculated-time-display .time-text {
  font-weight: bold;
  color: #333;
}
.buffer-notice {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}
</style>

