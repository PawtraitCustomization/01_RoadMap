<template>
  <view class="modal" v-if="show" @click.self="$emit('close')">
    <view class="modal-content" @click.stop>
      <h3 class="modal-title">编辑车辆信息</h3>
      
      <scroll-view scroll-y="true" class="form-scroll-view">
        <view class="form">
          <view class="form-group">
            <label class="form-label">车辆备注</label>
            <view class="input-with-picker">
              <input
                class="form-input picker-input-field"
                v-model="editableVehicle.vehicle_remark"
                placeholder="可手动填写，如：1号车"
                maxlength="20"
              />
              <picker
                mode="selector"
                :range="vehicleRemarkOptions"
                :value="selectedVehicleRemarkIndex"
                @change="handleVehicleRemarkChange"
              >
                <view class="picker-btn">选</view>
              </picker>
            </view>
          </view>

          <view class="form-group">
            <label class="form-label">车辆编组</label>
            <picker
              mode="selector"
              :range="fleetGroupLabels"
              :value="selectedFleetGroupIndex"
              @change="handleFleetGroupChange"
            >
              <view class="form-input picker-value">{{ selectedFleetGroupLabel }}</view>
            </picker>
          </view>

          <view class="form-group">
            <label class="form-label">车型与车牌</label>
            <view class="input-with-picker">
              <input class="form-input picker-input-field" v-model="editableVehicle.model_name" placeholder="例如: 别克GL8" />
              <picker
                mode="selector"
                :range="vehicleModelOptions"
                :value="selectedVehicleModelIndex"
                @change="handleVehicleModelChange"
              >
                <view class="picker-btn">选</view>
              </picker>
            </view>
            <view class="input-with-picker">
              <input class="form-input picker-input-field" v-model="editableVehicle.license_plate" placeholder="例如: 京A88888" />
              <picker
                mode="selector"
                :range="currentPlateOptions"
                :value="selectedPlateIndex"
                @change="handlePlateChange"
              >
                <view :class="['picker-btn', { disabled: currentPlateOptions.length === 0 }]">选</view>
              </picker>
            </view>
          </view>

          <view class="form-group">
            <label class="form-label">司机信息</label>
            <view class="input-with-picker">
              <input class="form-input picker-input-field" v-model="editableVehicle.driver_name" placeholder="司机姓名" />
              <picker
                mode="selector"
                :range="driverNameOptions"
                :value="selectedDriverIndex"
                @change="handleDriverChange"
              >
                <view class="picker-btn">选</view>
              </picker>
            </view>
            <input class="form-input" type="tel" v-model="editableVehicle.driver_phone" placeholder="司机手机号" />
          </view>

        </view>
      </scroll-view>

      <view class="modal-actions">
        <button class="action-button cancel-btn" @click="$emit('close')">取消</button>
        <button class="action-button save-btn" @click="handleSave">保存</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import {
  DEFAULT_DRIVERS,
  DEFAULT_VEHICLES,
  DEFAULT_VEHICLE_REMARKS,
  FLEET_GROUP_OPTIONS,
} from '../../../common/mockData.js';

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  vehicle: {
    type: Object,
    default: () => null
  }
});

const emit = defineEmits(['close', 'update']);

const editableVehicle = ref(null);
const fleetGroupLabels = FLEET_GROUP_OPTIONS.map(option => option.label);
const vehicleModelOptions = DEFAULT_VEHICLES.map(vehicle => vehicle.model_name);
const driverNameOptions = DEFAULT_DRIVERS.map(driver => driver.name);
const vehicleRemarkOptions = [...DEFAULT_VEHICLE_REMARKS];

const selectedVehicleRemarkIndex = computed(() => {
  const remark = editableVehicle.value?.vehicle_remark || '';
  const index = vehicleRemarkOptions.findIndex(option => option === remark);
  return index >= 0 ? index : 0;
});

const selectedFleetGroupIndex = computed(() => {
  const currentValue = editableVehicle.value?.fleet_group || 'main_fleet';
  const index = FLEET_GROUP_OPTIONS.findIndex(option => option.value === currentValue);
  return index >= 0 ? index : 0;
});

const selectedFleetGroupLabel = computed(() => FLEET_GROUP_OPTIONS[selectedFleetGroupIndex.value]?.label || '主车队');

const currentVehicleConfig = computed(() => {
  const modelName = editableVehicle.value?.model_name || '';
  return DEFAULT_VEHICLES.find(vehicle => vehicle.model_name === modelName) || null;
});

const currentPlateOptions = computed(() => currentVehicleConfig.value?.plates || []);

const selectedVehicleModelIndex = computed(() => {
  const modelName = editableVehicle.value?.model_name || '';
  const index = DEFAULT_VEHICLES.findIndex(vehicle => vehicle.model_name === modelName);
  return index >= 0 ? index : 0;
});

const selectedPlateIndex = computed(() => {
  const plate = editableVehicle.value?.license_plate || '';
  const index = currentPlateOptions.value.findIndex(item => item === plate);
  return index >= 0 ? index : 0;
});

const selectedDriverIndex = computed(() => {
  const driverName = editableVehicle.value?.driver_name || '';
  const index = DEFAULT_DRIVERS.findIndex(driver => driver.name === driverName);
  return index >= 0 ? index : 0;
});

watch(() => props.vehicle, (newVal) => {
  if (newVal) {
    // Create a deep copy for editing to avoid mutating the prop
    editableVehicle.value = JSON.parse(JSON.stringify(newVal));
  } else {
    editableVehicle.value = null;
  }
}, { immediate: true });

const handleSave = () => {
  if (editableVehicle.value) {
    const vehicleRemark = String(editableVehicle.value.vehicle_remark || '').trim();
    if (!vehicleRemark) {
      uni.showToast({ title: '请填写车辆备注', icon: 'none' });
      return;
    }
    editableVehicle.value.vehicle_remark = vehicleRemark;
    emit('update', editableVehicle.value);
  }
};

const handleVehicleRemarkChange = (event) => {
  if (!editableVehicle.value) return;
  const index = Number(event.detail?.value || 0);
  editableVehicle.value.vehicle_remark = vehicleRemarkOptions[index] || '';
};

const handleFleetGroupChange = (event) => {
  if (!editableVehicle.value) return;
  const index = Number(event.detail?.value || 0);
  editableVehicle.value.fleet_group = FLEET_GROUP_OPTIONS[index]?.value || 'main_fleet';
};

const handleVehicleModelChange = (event) => {
  if (!editableVehicle.value) return;
  const index = Number(event.detail?.value || 0);
  const selectedVehicle = DEFAULT_VEHICLES[index];
  if (!selectedVehicle) return;

  editableVehicle.value.model_name = selectedVehicle.model_name;
  editableVehicle.value.max_seats = selectedVehicle.max_seats;
  editableVehicle.value.license_plate = '';
};

const handlePlateChange = (event) => {
  if (!editableVehicle.value || currentPlateOptions.value.length === 0) return;
  const index = Number(event.detail?.value || 0);
  editableVehicle.value.license_plate = currentPlateOptions.value[index] || '';
};

const handleDriverChange = (event) => {
  if (!editableVehicle.value) return;
  const index = Number(event.detail?.value || 0);
  const selectedDriver = DEFAULT_DRIVERS[index];
  if (!selectedDriver) return;

  editableVehicle.value.driver_name = selectedDriver.name;
  editableVehicle.value.driver_phone = selectedDriver.phone;
};
</script>

<style scoped>
.modal {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}

.modal-content {
  width: 90%;
  max-width: 400px;
  height: 80vh;
  background-color: white;
  border-radius: 8px;
  padding: 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
}

.modal-title {
  font-size: 18px;
  font-weight: bold;
  text-align: center;
  margin-bottom: 20px;
}

.form-scroll-view {
  flex: 1;
  height: 0;
  min-height: 0;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-bottom: 12px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: 14px;
  color: #606266;
  font-weight: bold;
}

.form-input {
  background-color: #f8f9fa;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px 12px;
  font-size: 15px;
}

.input-with-picker {
  display: flex;
  align-items: center;
  width: 100%;
}

.picker-input-field {
  flex: 1;
  min-width: 0;
  border-radius: 4px 0 0 4px;
}

.picker-btn {
  width: 42px;
  height: 38px;
  line-height: 38px;
  text-align: center;
  border: 1px solid #dcdfe6;
  border-left: 0;
  border-radius: 0 4px 4px 0;
  background-color: #f4f4f5;
  color: #606266;
  font-size: 13px;
}

.picker-btn.disabled {
  color: #c0c4cc;
  background-color: #f8f9fa;
}

.tag-input { flex: 1; }
.picker-value { color: #303133; }

.modal-actions {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

.action-button {
  flex: 1;
  padding: 10px;
  font-size: 16px;
  border-radius: 5px;
  border: none;
}

.cancel-btn {
  background-color: #f0f2f5;
  color: #606266;
}

.save-btn {
  background-color: #C8102E;
  color: white;
}
</style>
