<template>
  <view class="vehicle-card">
    <view class="card-header">
      <view class="card-title">
        <text class="vehicle-remark">{{ vehicle.vehicle_remark || '车辆' }}</text>
        <text v-if="vehicle.vip_tag" class="vip-tag">（{{ vehicle.vip_tag }}）</text>
        <text class="group-tag">{{ fleetGroupText }}</text>
      </view>
      <view :class="['capacity-tag', capacityStatus.color]">
        {{ capacityStatus.text }}
      </view>
    </view>

    <view class="info-grid">
      <text class="grid-label">车型:</text>
      <text class="grid-value">{{ vehicle.model_name }}</text>
      <text class="grid-label">车牌:</text>
      <text class="grid-value">{{ vehicle.license_plate || '暂未填写' }}</text>
    </view>

    <view class="contact-grid">
      <view class="contact-row">
        <text class="grid-label">司机:</text>
        <text class="grid-value">{{ vehicle.driver_name || '待定' }}</text>
        <text class="grid-value phone">{{ vehicle.driver_phone || '' }}</text>
        <button v-if="vehicle.driver_phone" class="call-btn" @click.stop="$emit('make-call', vehicle.driver_phone)">呼叫</button>
      </view>
    </view>

    <view class="passenger-list-wrapper">
      <view class="passenger-list-header">
        <text>已分配乘员</text>
        <text>{{ vehicle.assigned_passenger_ids.length }} / {{ vehicle.max_seats }}</text>
      </view>
      <view class="passenger-list">
        <text v-if="vehicle.assigned_passenger_ids.length === 0" class="no-passenger">暂无乘员</text>
        <template v-else>
          <text v-for="passengerId in vehicle.assigned_passenger_ids" :key="passengerId" class="passenger-tag" @click.stop="$emit('unassign-passenger', passengerId)">
            {{ getPassengerName(passengerId) }} <text class="remove-icon">x</text>
          </text>
        </template>
      </view>
    </view>

    <view class="assign-action-bar">
      <button class="assign-btn" @click.stop="$emit('request-assignment', vehicle.vehicle_id)">
        + 分配已勾选人员至本车
      </button>
    </view>

    <view class="card-footer">
      <button class="footer-btn edit-btn" @click.stop="$emit('edit-vehicle', vehicle.vehicle_id)">编辑信息</button>
      <button class="footer-btn move-btn" :disabled="!canMoveUp" @click.stop="$emit('move-vehicle', vehicle.vehicle_id, 'up')">上移</button>
      <button class="footer-btn move-btn" :disabled="!canMoveDown" @click.stop="$emit('move-vehicle', vehicle.vehicle_id, 'down')">下移</button>
      <button class="footer-btn delete-btn" @click.stop="$emit('delete-vehicle', vehicle.vehicle_id)">删除车辆</button>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  vehicle: {
    type: Object,
    required: true
  },
  passengers: {
    type: Array,
    required: true
  },
  canMoveUp: {
    type: Boolean,
    default: true
  },
  canMoveDown: {
    type: Boolean,
    default: true
  }
});

defineEmits(['make-call', 'unassign-passenger', 'request-assignment', 'edit-vehicle', 'move-vehicle', 'toggle-lock', 'delete-vehicle']);

const getPassengerName = (passengerId) => {
  const passenger = props.passengers.find(p => p.passenger_id === passengerId);
  return passenger ? passenger.name : '未知';
};

const fleetGroupText = computed(() => props.vehicle.fleet_group === 'independent' ? '工作车' : '主车队');

const capacityStatus = computed(() => {
  if (props.vehicle.is_locked) {
    return { text: '已锁定', color: 'red' };
  }
  const remaining = props.vehicle.max_seats - props.vehicle.assigned_passenger_ids.length;
  if (remaining <= 0) {
    return { text: '满载', color: 'red' };
  }
  if (remaining === 1) {
    return { text: `余${remaining}`, color: 'orange' };
  }
  return { text: `余${remaining}`, color: 'green' };
});
</script>

<style scoped>
.vehicle-card {
  background-color: #fff;
  border: 1px solid #E4E7ED;
  border-radius: 8px;
  margin-bottom: 15px;
  padding: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f5f5f5;
}
.card-title {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-size: 16px;
  font-weight: bold;
}
.vehicle-remark {
  font-size: 20px;
  color: #303133;
}
.vip-tag {
  font-size: 14px;
  color: #C8102E;
}
.group-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background-color: #FDF6EC;
  color: #E6A23C;
  font-size: 12px;
  font-weight: normal;
}
.capacity-tag {
  padding: 3px 10px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: bold;
}
.capacity-tag.green { background-color: #67C23A; }
.capacity-tag.orange { background-color: #E6A23C; }
.capacity-tag.red { background-color: #F56C6C; }

.info-grid, .contact-grid {
  font-size: 14px;
  margin-bottom: 10px;
  display: grid;
  gap: 8px;
}
.info-grid {
  grid-template-columns: 50px auto;
}
.contact-grid {
  border-top: 1px solid #f5f5f5;
  padding-top: 10px;
}

.grid-label { color: #606266; }
.grid-value { color: #303133; }
.grid-value.phone { color: #909399; }

.contact-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.contact-row .grid-label { width: 50px; flex-shrink: 0; }
.contact-row .grid-value { flex-grow: 1; }

.call-btn {
  font-size: 12px;
  padding: 0 10px;
  margin: 0;
  background: #ecf5ff;
  color: #409eff;
  border: 1px solid #b3d8ff;
  line-height: 2.2;
  height: 28px;
  border-radius: 4px;
}

.passenger-list-wrapper {
  background-color: #f8f9fa;
  border: 1px solid #eee;
  border-radius: 4px;
  padding: 8px;
  margin-top: 10px;
}
.passenger-list-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}
.passenger-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.no-passenger {
  font-size: 13px;
  color: #909399;
}
.passenger-tag {
  background-color: #e8f5e9;
  color: #4caf50;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.remove-icon {
  color: #F56C6C;
  font-weight: bold;
  cursor: pointer;
}

.assign-action-bar {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f5f5f5;
}
.assign-btn {
  width: 100%;
  background-color: #2c64c2;
  color: white;
  font-size: 14px;
  font-weight: bold;
}
.assign-btn:hover {
  background-color: #2758a8;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  border-top: 1px solid #f5f5f5;
  padding-top: 10px;
}
.lock-label {
  font-size: 14px;
  color: #606266;
  display: flex;
  align-items: center;
}
.footer-btn {
  font-size: 12px;
  padding: 0 10px;
  line-height: 2.2;
  margin: 0;
  border-radius: 4px;
}
.edit-btn {
  background-color: #fff;
  color: #409eff;
  border: 1px solid #b3d8ff;
}
.move-btn {
  background-color: #F4F4F5;
  color: #606266;
  border: 1px solid #DCDFE6;
}
.move-btn[disabled] {
  color: #C0C4CC;
  background-color: #F5F7FA;
  border-color: #EBEEF5;
}
.delete-btn {
  background-color: #fef0f0;
  color: #F56C6C;
  border: 1px solid #fbc4c4;
}


</style>
