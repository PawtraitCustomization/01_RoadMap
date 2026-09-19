<template>
  <view class="schedule-page">
    <view class="header-card">
      <text class="page-title">日程计划管理</text>
      <text class="page-subtitle">主车队公共时间轴 / 独立工作车专属时间轴</text>
    </view>

    <view class="switcher-card">
      <text class="section-label">调度对象</text>
      <scroll-view scroll-x="true" class="target-scroll" :show-scrollbar="false">
        <view class="target-list">
          <button
            v-for="target in scheduleTargets"
            :key="target.key"
            :class="['target-tab', { active: selectedTargetKey === target.key }]"
            @click="selectTarget(target.key)"
          >
            {{ target.label }}
          </button>
        </view>
      </scroll-view>
    </view>

    <view class="route-panel">
      <view class="route-header">
        <view>
          <text class="route-title">{{ selectedTargetLabel }}</text>
          <text class="route-desc">{{ selectedTargetDesc }}</text>
        </view>
        <text class="node-count">{{ routePoints.length }} 个节点</text>
      </view>

      <view v-if="routePoints.length > 0" class="node-list">
        <view v-for="(point, index) in routePoints" :key="`${selectedTargetKey}_${index}`" class="node-card">
          <view class="node-index">
            <text>{{ index + 1 }}</text>
          </view>

          <view class="node-content">
            <text class="node-time">{{ point.time || '时间待定' }}</text>
            <text class="node-name">{{ point.name || '未填写地点/内容' }}</text>
          </view>

          <view class="node-actions">
            <button class="text-btn" :disabled="index === 0" @click="moveNode(index, 'up')">上移</button>
            <button class="text-btn" :disabled="index === routePoints.length - 1" @click="moveNode(index, 'down')">下移</button>
            <button class="text-btn edit" @click="openEditForm(index)">编辑</button>
            <button class="text-btn danger" @click="confirmDelete(index)">删除</button>
          </view>
        </view>
      </view>

      <view v-else class="empty-state">
        <text class="empty-title">暂无行程节点</text>
        <text class="empty-desc">点击下方按钮添加时间与地点，形成清晰的调度时间轴。</text>
      </view>

      <button class="add-btn" @click="openAddForm">+ 添加行程节点</button>
    </view>

    <view v-if="isFormVisible" class="form-mask" @click.self="closeForm">
      <view class="form-panel" @click.stop>
        <text class="form-title">{{ editingIndex === -1 ? '添加行程节点' : '编辑行程节点' }}</text>

        <view class="form-group">
          <text class="form-label">时间</text>
          <picker mode="time" :value="formData.time" @change="handleTimeChange">
            <view class="form-input picker-input">
              {{ formData.time || '请选择时间' }}
            </view>
          </picker>
        </view>

        <view class="form-group">
          <text class="form-label">地点/内容</text>
          <view class="input-with-picker">
            <input
              class="form-input picker-input-field"
              v-model="formData.name"
              placeholder="填写地点"
              maxlength="40"
            />
            <picker
              mode="selector"
              :range="landmarkNames"
              @change="handleLandmarkChange"
            >
              <view class="picker-btn">选</view>
            </picker>
          </view>
        </view>

        <view class="form-actions">
          <button class="cancel-btn" @click="closeForm">取消</button>
          <button class="save-btn" @click="saveNode">保存</button>
        </view>
      </view>
    </view>

    <text class="system-footer">System Build v3.0_release | L-Charged</text>
  </view>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { onShareAppMessage } from '@dcloudio/uni-app';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../store/activityStore.js';
import { DEFAULT_LANDMARKS } from '../../common/mockData.js';
import { getVehicleRemark } from '../../common/vehicleFormatter.js';
import { createShareAppMessage } from '../../common/shareConfig.js';

const activityStore = useActivityStore();
const { currentDaySchedule } = storeToRefs(activityStore);

onShareAppMessage(() => createShareAppMessage());

const selectedTargetKey = ref('main');
const isFormVisible = ref(false);
const editingIndex = ref(-1);
const formData = reactive({ time: '', name: '' });

const landmarkNames = computed(() => DEFAULT_LANDMARKS.map(landmark => landmark.name));

const independentVehicles = computed(() => {
  const fleet = currentDaySchedule.value?.fleet || [];
  return fleet
    .filter(vehicle => vehicle.fleet_group === 'independent');
});

const scheduleTargets = computed(() => [
  { key: 'main', label: '主车队', type: 'main' },
  ...independentVehicles.value.map(vehicle => ({
    key: vehicle.vehicle_id,
    label: `${getVehicleRemark(vehicle)}(工作车)`,
    type: 'vehicle',
    vehicleId: vehicle.vehicle_id,
  })),
]);

const selectedTarget = computed(() => {
  return scheduleTargets.value.find(target => target.key === selectedTargetKey.value) || scheduleTargets.value[0];
});

const selectedVehicle = computed(() => {
  if (selectedTarget.value?.type !== 'vehicle') return null;
  return independentVehicles.value.find(vehicle => vehicle.vehicle_id === selectedTarget.value.vehicleId) || null;
});

const selectedTargetLabel = computed(() => selectedTarget.value?.label || '主车队');
const selectedTargetDesc = computed(() => {
  if (selectedTarget.value?.type === 'vehicle') {
    return '当前编辑该工作车的独立专属时间轴';
  }
  return '当前编辑所有主车队车辆共用的公共时间轴';
});

const routePoints = computed(() => {
  if (selectedTarget.value?.type === 'vehicle') {
    return selectedVehicle.value?.independent_route?.points || [];
  }
  return currentDaySchedule.value?.main_route?.points || [];
});

const getRouteTargetPayload = () => {
  if (selectedTarget.value?.type === 'vehicle') {
    return { type: 'vehicle', vehicleId: selectedTarget.value.vehicleId };
  }
  return { type: 'main' };
};

watch(scheduleTargets, (targets) => {
  if (!targets.some(target => target.key === selectedTargetKey.value)) {
    selectedTargetKey.value = 'main';
  }
}, { immediate: true });

const selectTarget = (key) => {
  selectedTargetKey.value = key;
  closeForm();
};

const resetForm = () => {
  formData.time = '';
  formData.name = '';
  editingIndex.value = -1;
};

const openAddForm = () => {
  resetForm();
  isFormVisible.value = true;
};

const openEditForm = (index) => {
  const point = routePoints.value[index];
  if (!point) return;
  editingIndex.value = index;
  formData.time = point.time || '';
  formData.name = point.name || '';
  isFormVisible.value = true;
};

const closeForm = () => {
  isFormVisible.value = false;
  resetForm();
};

const handleTimeChange = (event) => {
  formData.time = event.detail?.value || '';
};

const handleLandmarkChange = (event) => {
  const index = Number(event.detail?.value || 0);
  formData.name = landmarkNames.value[index] || '';
};

const saveNode = () => {
  const name = formData.name.trim();
  if (!formData.time || !name) {
    uni.showToast({ title: '请填写时间和地点', icon: 'none' });
    return;
  }

  const payload = getRouteTargetPayload();
  const pointData = { time: formData.time, name };
  if (editingIndex.value === -1) {
    activityStore.addRouteNode(payload, pointData);
  } else {
    activityStore.updateRouteNode(payload, editingIndex.value, pointData);
  }

  closeForm();
};

const moveNode = (index, direction) => {
  uni.vibrateShort();
  activityStore.moveRouteNode(getRouteTargetPayload(), index, direction);
};

const confirmDelete = (index) => {
  uni.showModal({
    title: '确认删除',
    content: '确定删除该行程节点吗？',
    confirmColor: '#C8102E',
    success: (res) => {
      if (res.confirm) {
        uni.vibrateShort();
        activityStore.deleteRouteNode(getRouteTargetPayload(), index);
      }
    },
  });
};
</script>

<style scoped>
.schedule-page {
  min-height: 100vh;
  padding: 14px;
  padding-bottom: 36px;
  background-color: #F8F9FA;
  box-sizing: border-box;
}

.header-card,
.switcher-card,
.route-panel {
  background-color: #FFFFFF;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.header-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  margin-bottom: 12px;
  border-left: 4px solid #C8102E;
}

.page-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.page-subtitle {
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
}

.switcher-card {
  padding: 14px;
  margin-bottom: 12px;
}

.section-label {
  display: block;
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: bold;
  color: #303133;
}

.target-scroll {
  width: 100%;
  white-space: nowrap;
}

.target-list {
  display: inline-flex;
  gap: 10px;
  min-width: 100%;
}

.target-tab {
  margin: 0;
  padding: 0 16px;
  height: 38px;
  line-height: 38px;
  border: 1px solid #DCDFE6;
  border-radius: 19px;
  background-color: #FFFFFF;
  color: #303133;
  font-size: 14px;
}

.target-tab.active {
  border-color: #C8102E;
  background-color: #C8102E;
  color: #FFFFFF;
  font-weight: bold;
}

.route-panel {
  padding: 14px;
}

.route-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #EBEEF5;
}

.route-title,
.route-desc {
  display: block;
}

.route-title {
  font-size: 17px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.route-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.node-count {
  flex-shrink: 0;
  align-self: flex-start;
  padding: 3px 8px;
  border-radius: 12px;
  background-color: #FDF6EC;
  color: #E6A23C;
  font-size: 12px;
}

.node-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.node-card {
  display: flex;
  gap: 12px;
  padding: 14px;
  background-color: #FFFFFF;
  border: 1px solid #EBEEF5;
  border-radius: 8px;
}

.node-index {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  line-height: 28px;
  text-align: center;
  border-radius: 50%;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 14px;
  font-weight: bold;
}

.node-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.node-time {
  font-size: 18px;
  font-weight: bold;
  color: #C8102E;
}

.node-name {
  font-size: 15px;
  color: #303133;
  line-height: 1.5;
}

.node-actions {
  width: 76px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.text-btn {
  margin: 0;
  padding: 0;
  height: 28px;
  line-height: 28px;
  border-radius: 4px;
  background-color: #F4F4F5;
  color: #606266;
  font-size: 12px;
}

.text-btn[disabled] {
  color: #C0C4CC;
  background-color: #F5F7FA;
}

.text-btn.edit {
  background-color: #ECF5FF;
  color: #409EFF;
}

.text-btn.danger {
  background-color: #FEF0F0;
  color: #F56C6C;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 36px 12px;
  color: #909399;
}

.empty-title {
  font-size: 16px;
  font-weight: bold;
  color: #606266;
}

.empty-desc {
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.add-btn {
  margin: 18px 0 0;
  width: 100%;
  height: 46px;
  line-height: 46px;
  border-radius: 8px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 16px;
  font-weight: bold;
}

.form-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  background-color: rgba(0, 0, 0, 0.45);
}

.form-panel {
  width: 100%;
  padding: 20px 16px 24px;
  background-color: #FFFFFF;
  border-radius: 16px 16px 0 0;
  box-sizing: border-box;
}

.form-title {
  display: block;
  margin-bottom: 18px;
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  text-align: center;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: bold;
  color: #606266;
}

.form-input {
  height: 44px;
  line-height: 44px;
  padding: 0 12px;
  border: 1px solid #DCDFE6;
  border-radius: 6px;
  background-color: #F8F9FA;
  color: #303133;
  font-size: 15px;
  box-sizing: border-box;
}

.picker-input {
  color: #606266;
}

.input-with-picker {
  display: flex;
  align-items: center;
  width: 100%;
}

.picker-input-field {
  flex: 1;
  min-width: 0;
  border-radius: 6px 0 0 6px;
}

.picker-btn {
  width: 42px;
  height: 44px;
  line-height: 44px;
  text-align: center;
  border: 1px solid #DCDFE6;
  border-left: 0;
  border-radius: 0 6px 6px 0;
  background-color: #F4F4F5;
  color: #606266;
  font-size: 13px;
  box-sizing: border-box;
}

.form-actions {
  display: flex;
  gap: 12px;
  padding-top: 4px;
}

.cancel-btn,
.save-btn {
  flex: 1;
  margin: 0;
  height: 44px;
  line-height: 44px;
  border-radius: 6px;
  font-size: 16px;
}

.cancel-btn {
  background-color: #F4F4F5;
  color: #606266;
}

.save-btn {
  background-color: #C8102E;
  color: #FFFFFF;
  font-weight: bold;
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
