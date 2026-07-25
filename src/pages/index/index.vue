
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
    <view class="card-wrapper">
      <RoutePlanner />
    </view>


    <ActionBar />
  </view>
</template>

<script setup>
import DateSwitcher from './components/DateSwitcher.vue';
import ActionBar from './components/ActionBar.vue';
import FlightForm from './components/FlightForm.vue';
import PassengerPoolForm from './components/PassengerPoolForm.vue';
import FleetDispatch from './components/FleetDispatch.vue';
import RoutePlanner from './components/RoutePlanner.vue';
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


</style>

