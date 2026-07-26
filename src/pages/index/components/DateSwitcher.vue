<template>
  <view class="date-switcher-container">
    <button
      class="arrow-btn"
      :disabled="currentIndex <= 0"
      @tap="handlePrevDay"
    >
      前一天
    </button>

    <view class="date-display">
      <picker mode="date" :value="currentDate" @change="handleDateChange">
        <view class="date-picker-content">
          <text class="day-label">当前编排：第 {{ displayDayNumber }} 天</text>
          <text class="date-text">{{ currentDate || '未选择日期' }}</text>
        </view>
      </picker>
    </view>

    <button class="arrow-btn" @tap="handleNextDay">后一天</button>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();

const schedules = computed(() => activityStore.state?.schedules || []);
const currentIndex = computed(() => Number(activityStore.state?.currentDayIndex || 0));
const currentSchedule = computed(() => schedules.value[currentIndex.value] || null);
const currentDate = computed(() => currentSchedule.value?.date || '');

const toDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPreviousDateString = (dateString) => {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return toDateString(date);
};

const findScheduleByDate = (date) => {
  return schedules.value.find((schedule) => schedule.date === date);
};

const createSchedule = (date) => ({
  date,
  activity_id: `act_${Date.now()}`,
  title: '新的接待活动',
  flight_info: { arrival_flight: '', arrival_time: '' },
  fleet: [],
  passenger_pool: [],
  route: { points: [{ name: '出发地', time: '' }, { name: '目的地', time: '' }] },
});

const isScheduleEdited = (schedule) => {
  if (!schedule) return false;

  const hasBasicInfo = Boolean(
    (schedule.title && schedule.title !== '新的接待活动')
    || schedule.leader
    || schedule.flight_info?.arrival_flight
    || schedule.flight_info?.arrival_time
    || schedule.flight_info?.terminal
  );
  const hasFleetOrPassengers = Boolean(schedule.fleet?.length || schedule.passenger_pool?.length);
  const routePoints = schedule.route?.points || [];
  const hasCustomRoute = routePoints.some((point, index) => {
    const defaultName = index === 0 ? '出发地' : index === routePoints.length - 1 ? '目的地' : '新的途经点';
    return Boolean(
      (point.name && point.name !== defaultName)
      || point.time
      || point.duration
    );
  });

  return hasBasicInfo || hasFleetOrPassengers || hasCustomRoute;
};

const getDisplayDayNumber = (date) => {
  if (!date) return 1;

  let dayNumber = 1;
  let previousDate = getPreviousDateString(date);

  while (true) {
    const previousSchedule = findScheduleByDate(previousDate);
    if (!previousSchedule || !isScheduleEdited(previousSchedule)) {
      break;
    }

    dayNumber += 1;
    previousDate = getPreviousDateString(previousDate);
  }

  return dayNumber;
};

const displayDayNumber = computed(() => getDisplayDayNumber(currentDate.value));

const sortSchedules = () => {
  activityStore.state.schedules.sort((a, b) => new Date(a.date) - new Date(b.date));
};

const switchToDate = (date) => {
  if (!activityStore.state.schedules.some((schedule) => schedule.date === date)) {
    activityStore.state.schedules.push(createSchedule(date));
  }
  sortSchedules();
  activityStore.state.currentDayIndex = activityStore.state.schedules.findIndex((schedule) => schedule.date === date);
};

const handlePrevDay = () => {
  if (currentIndex.value > 0) {
    activityStore.state.currentDayIndex = currentIndex.value - 1;
  }
};

const handleNextDay = () => {
  const baseDate = currentDate.value || toDateString(new Date());
  const nextDate = new Date(`${baseDate}T00:00:00`);
  nextDate.setDate(nextDate.getDate() + 1);
  switchToDate(toDateString(nextDate));
};

const handleDateChange = (e) => {
  const newDate = e.detail.value;
  if (newDate) {
    switchToDate(newDate);
  }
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
  cursor: not-allowed;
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
