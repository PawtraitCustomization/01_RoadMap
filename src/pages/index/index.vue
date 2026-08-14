
<template>
  <view class="page-container">
    <DateSwitcher />

    <view class="card-wrapper">
      <FlightForm />
    </view>
    <view class="card-wrapper">
      <PassengerPoolForm />
    </view>
    <view class="card-wrapper">
      <FleetDispatch />
    </view>

    <view class="danger-zone">
      <button class="reset-btn" @click="handleResetAllData">
        结束本次任务并清空数据
      </button>
    </view>

    <text class="system-footer">System Build v2.1.0_release | L-Charged</text>
    <ActionBar />
  </view>
</template>

<script setup>
import { onMounted } from 'vue';
import DateSwitcher from './components/DateSwitcher.vue';
import ActionBar from './components/ActionBar.vue';
import FlightForm from './components/FlightForm.vue';
import PassengerPoolForm from './components/PassengerPoolForm.vue';
import FleetDispatch from './components/FleetDispatch.vue';
import { useActivityStore } from '../../store/activityStore.js';

const activityStore = useActivityStore();

onMounted(() => {
  uni.showLoading({
    title: '本地加密挂载中...',
    mask: true
  });

  setTimeout(() => {
    uni.hideLoading();
    uni.showToast({
      title: '系统初始化完成',
      icon: 'success',
      duration: 1000
    });
  }, 600);
});

const handleResetAllData = () => {
  uni.showModal({
    title: '提示',
    content: '此操作将彻底清空当前录入的所有车辆、人员和日程安排，且无法恢复。是否确认清空？',
    confirmColor: '#C8102E',
    success: (res) => {
      if (res.confirm) {
        uni.vibrateShort();
        activityStore.resetAllData();
        uni.showToast({ title: '数据已清空', icon: 'success' });
      }
    }
  });
};
</script>

<style scoped>
.page-container {
  background-color: #F8F9FA;
  min-height: 100vh;
  padding: 10px;
  padding-bottom: 140px; /* 280rpx safe-area */
}

.card-wrapper {
  background-color: #FFFFFF;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 12px;
  padding: 15px;
}

.danger-zone {
  padding: 28px 15px 18px;
}

.reset-btn {
  width: 100%;
  height: 44px;
  line-height: 44px;
  margin: 0;
  border: 1px solid #D8DCE6;
  border-radius: 8px;
  background-color: transparent;
  color: #909399;
  font-size: 14px;
}

.reset-btn::after {
  border: 0;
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
