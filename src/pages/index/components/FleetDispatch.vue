<template>
  <view class="dispatch-container">
    <!-- 头部操作栏 -->
    <view class="header-bar">
      <h3 class="section-title">车队编排</h3>
      <button class="add-vehicle-btn" @click="showVehicleLibrary = true">+ 添加车辆</button>
    </view>

    <!-- 车辆卡片列表 -->
    <view class="vehicle-list">
      <vehicle-card 
        v-for="(vehicle, index) in fleet"
        :key="vehicle.vehicle_id"
        :vehicle="vehicle"
        :passengers="schedule.passenger_pool"
        :can-move-up="index > 0"
        :can-move-down="index < fleet.length - 1"
        @edit-vehicle="handleEditVehicle"
        @move-vehicle="handleMoveVehicle"
        @delete-vehicle="handleDeleteVehicle"

        @make-call="handleMakeCall"
        @unassign-passenger="handleUnassignPassenger"
        @request-assignment="handleRequestAssignment"
      />
    </view>
    
    <view v-if="!schedule.fleet || schedule.fleet.length === 0" class="empty-fleet">
      <text>暂无车辆，请点击上方按钮添加</text>
    </view>

    <!-- 待分配人员池 -->
    <view class="unassigned-pool" v-if="unassignedPassengers.length > 0">
      <h4 class="pool-title">待分配人员 (点击选中)</h4>
      <view class="pool-content">
        <text v-for="passenger in unassignedPassengers" :key="passenger.passenger_id"
              :class="{'selected': selectedPassengerIds.includes(passenger.passenger_id)}"
              class="passenger-tag-lg"
              @click="togglePassengerSelection(passenger.passenger_id)">
          {{ passenger.name }}
        </text>
      </view>
    </view>

    <!-- 车辆库弹窗 -->
    <view class="modal-container" v-if="showVehicleLibrary">
      <view class="modal-content">
        <h4 class="modal-title">从车库选择车辆</h4>
        <scroll-view scroll-y="true" class="library-scroll">
          <view v-for="v in defaultVehicles" :key="v.model_name" class="library-item" @click="handleAddVehicle(v)">
            {{ v.model_name }} (核载{{v.max_seats}}人)
          </view>
        </scroll-view>
        <view class="modal-actions">
          <button class="action-button cancel-btn" @click="showVehicleLibrary = false">关闭</button>
        </view>
      </view>
    </view>

    <!-- 编辑车辆弹窗 -->
    <vehicle-edit-modal
      :show="isEditModalVisible"
      :vehicle="editingVehicle"
      @close="isEditModalVisible = false"
      @update="handleUpdateVehicle"
    />

    <view class="modal-container" v-if="showReportingEventSelector">
      <view class="modal-content">
        <h4 class="modal-title">加入报送场次</h4>
        <text class="modal-desc">请选择这辆新车参加的报送场次</text>
        <checkbox-group @change="handleReportingEventSelectionChange">
          <label v-for="event in reportingEvents" :key="event.reporting_event_id" class="event-check-row">
            <checkbox
              :value="event.reporting_event_id"
              :checked="selectedReportingEventIds.includes(event.reporting_event_id)"
              color="#C8102E"
            />
            <text>{{ event.name }}</text>
          </label>
        </checkbox-group>
        <view class="modal-actions dual">
          <button class="action-button cancel-btn" @click="closeReportingEventSelector">暂不加入</button>
          <button class="action-button confirm-btn" @click="confirmReportingEventSelection">确认</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../../store/activityStore.js';
import { DEFAULT_VEHICLES } from '../../../common/mockData.js';
import VehicleCard from './VehicleCard.vue';
import VehicleEditModal from './VehicleEditModal.vue';

const activityStore = useActivityStore();
const { currentDaySchedule: schedule } = storeToRefs(activityStore);

const fleet = computed(() => schedule.value?.fleet || []);

// --- 车辆库弹窗 ---
const showVehicleLibrary = ref(false);
const defaultVehicles = ref(DEFAULT_VEHICLES);
const showReportingEventSelector = ref(false);
const pendingNewVehicleId = ref('');
const selectedReportingEventIds = ref([]);
const reportingEvents = computed(() => schedule.value?.reporting_events || []);

const handleAddVehicle = (vehicleData) => {
  uni.vibrateShort();
  const vehicleId = activityStore.addVehicle(vehicleData);
  showVehicleLibrary.value = false;
  if (vehicleId && reportingEvents.value.length > 0) {
    pendingNewVehicleId.value = vehicleId;
    selectedReportingEventIds.value = reportingEvents.value.map(event => event.reporting_event_id);
    showReportingEventSelector.value = true;
  }
};

const handleReportingEventSelectionChange = (event) => {
  selectedReportingEventIds.value = event.detail?.value || [];
};

const closeReportingEventSelector = () => {
  showReportingEventSelector.value = false;
  pendingNewVehicleId.value = '';
  selectedReportingEventIds.value = [];
};

const confirmReportingEventSelection = () => {
  activityStore.addVehicleToReportingEvents(pendingNewVehicleId.value, selectedReportingEventIds.value);
  closeReportingEventSelector();
};

// --- 编辑车辆弹窗 ---
const isEditModalVisible = ref(false);
const editingVehicle = ref(null);

const handleEditVehicle = (vehicleId) => {
  const vehicle = schedule.value.fleet.find(v => v.vehicle_id === vehicleId);
  if (vehicle) {
    editingVehicle.value = vehicle;
    isEditModalVisible.value = true;
  }
};

const handleUpdateVehicle = (updatedVehicle) => {
  const result = activityStore.updateVehicle(updatedVehicle);
  if (!result?.success) {
    uni.showToast({ title: result?.message || '车辆信息保存失败', icon: 'none', duration: 2500 });
    return;
  }
  isEditModalVisible.value = false;
  editingVehicle.value = null;
};

// --- 车辆卡片事件处理 ---
const handleDeleteVehicle = (vehicleId) => {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这辆车及其所有排班信息吗？',
    success: (res) => {
      if (res.confirm) {
        uni.vibrateShort();
        activityStore.deleteVehicle(vehicleId);
      }
    }
  });
};

const handleMoveVehicle = (vehicleId, direction) => {
  uni.vibrateShort();
  activityStore.moveVehicle(vehicleId, direction);
};

const handleMakeCall = (phone) => {
  if (!phone) {
    uni.showToast({ title: '号码为空', icon: 'none' });
    return;
  }
  uni.makePhoneCall({ phoneNumber: phone });
};

const handleUnassignPassenger = (passengerId) => {
  activityStore.unassignPassenger(passengerId);
};

// --- 乘员分配逻辑 ---
const selectedPassengerIds = ref([]);

const unassignedPassengers = computed(() => {
  const assignedIds = new Set(schedule.value.fleet.flatMap(v => v.assigned_passenger_ids));
  return schedule.value.passenger_pool.filter(p => !assignedIds.has(p.passenger_id));
});

const togglePassengerSelection = (passengerId) => {
  const index = selectedPassengerIds.value.indexOf(passengerId);
  if (index > -1) {
    selectedPassengerIds.value.splice(index, 1);
  } else {
    selectedPassengerIds.value.push(passengerId);
  }
};

const handleRequestAssignment = (vehicleId) => {
  if (selectedPassengerIds.value.length === 0) {
    uni.showToast({ title: '请先从下方选择待分配人员', icon: 'none' });
    return;
  }
  
  const vehicle = schedule.value.fleet.find(v => v.vehicle_id === vehicleId);
  if (!vehicle) return;

  const remainingSeats = vehicle.max_seats - vehicle.assigned_passenger_ids.length;
  if (selectedPassengerIds.value.length > remainingSeats) {
    uni.vibrateShort();
    uni.showToast({ title: `座位不足，该车仅剩 ${remainingSeats} 座`, icon: 'none' });
    return;
  }
  
  // 遍历选择的乘客ID，并逐一分配
  selectedPassengerIds.value.forEach(passengerId => {
    activityStore.assignPassengerToVehicle(passengerId, vehicleId);
  });
  
  // 分配后清空选择列表
  selectedPassengerIds.value = []; 
};
</script>

<style scoped>
.dispatch-container {
  padding: 10px;
  background-color: #F8F9FA;
  padding-bottom: 120px; /* 为底部人员池留出空间 */
}
.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid #E4E7ED;
}
.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}
.add-vehicle-btn {
  margin: 0;
  background-color: #C8102E;
  color: white;
  font-size: 14px;
  line-height: 2;
}

.empty-fleet {
  text-align: center;
  color: #909399;
  padding: 40px 0;
}

/* 底部待分配人员 */
.unassigned-pool {
  position: fixed;
  /* 抬高以避开底部主操作栏 (ActionBar), 60px 为预估高度 */
  bottom: 60px; 
  left: 0;
  right: 0;
  background-color: #FFFFFF;
  padding: 15px;
  /* 自身不再需要处理 safe-area，因为它已在主操作栏之上 */
  padding-bottom: 15px;
  border-top: 1px solid #f0f0f0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
  z-index: 100;
}
.pool-title { 
  font-size: 14px;
  margin-bottom: 10px;
  color: #606266;
  font-weight: bold;
}
.pool-content { 
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  max-height: 150px;
  overflow-y: auto;
}
.passenger-tag-lg { 
  padding: 8px 15px;
  border: 1px solid #dcdfe6;
  border-radius: 20px;
  font-size: 15px;
  transition: all 0.2s;
}
.passenger-tag-lg.selected { 
  background: #C8102E;
  color: white;
  border-color: #C8102E;
}

/* 弹窗通用样式 */
.modal-container {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}
.modal-content {
  width: 85%;
  max-width: 350px;
  background-color: white;
  padding: 20px;
  border-radius: 8px;
}
.modal-title {
  font-size: 16px;
  font-weight: bold;
  text-align: center;
  margin-bottom: 15px;
}
.modal-desc {
  display: block;
  margin-bottom: 12px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}
.event-check-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  border-bottom: 1px solid #f2f6fc;
  font-size: 14px;
  color: #303133;
}
.library-scroll {
  height: 250px;
  border-top: 1px solid #eee;
  border-bottom: 1px solid #eee;
}
.library-item {
  padding: 12px 10px;
  border-bottom: 1px solid #f5f5f5;
  font-size: 15px;
}
.library-item:active {
  background-color: #f5f5f5;
}
.modal-actions {
  display: flex;
  justify-content: center;
  margin-top: 15px;
}
.modal-actions.dual { gap: 12px; }
.action-button {
  flex: 1;
  padding: 8px;
  font-size: 15px;
  border-radius: 5px;
}
.cancel-btn {
  background-color: #f0f2f5;
  color: #606266;
  border: 1px solid #dcdfe6;
}
.confirm-btn {
  background-color: #C8102E;
  color: #FFFFFF;
  border: 1px solid #C8102E;
}
</style>
