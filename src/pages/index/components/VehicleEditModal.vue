<template>
  <view class="modal" v-if="show" @click.self="$emit('close')">
    <view class="modal-content" @click.stop>
      <h3 class="modal-title">编辑车辆信息</h3>
      
      <scroll-view scroll-y="true" class="form-scroll-view">
        <view class="form">
          <view class="form-group">
            <label class="form-label">车辆序号</label>
            <view class="input-group">
              <input class="form-input seq-input" type="number" v-model.number="editableVehicle.seq_num" />
              <text class="input-adornment">号车</text>
            </view>
          </view>

          <view class="form-group">
            <label class="form-label">车型与车牌</label>
            <input class="form-input" v-model="editableVehicle.model_name" placeholder="例如: 别克GL8" />
            <input class="form-input" v-model="editableVehicle.license_plate" placeholder="例如: 京A88888" />
          </view>

          <view class="form-group">
            <label class="form-label">司机信息</label>
            <input class="form-input" v-model="editableVehicle.driver_name" placeholder="司机姓名" />
            <input class="form-input" type="tel" v-model="editableVehicle.driver_phone" placeholder="司机手机号" />
          </view>

          <view class="form-group">
            <label class="form-label">随车联系人</label>
            <input class="form-input" v-model="editableVehicle.captain_name" placeholder="联系人姓名" />
            <input class="form-input" type="tel" v-model="editableVehicle.captain_phone" placeholder="联系人手机号" />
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
import { ref, watch, nextTick } from 'vue';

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
    emit('update', editableVehicle.value);
  }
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
  background-color: white;
  border-radius: 8px;
  padding: 20px;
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
  min-height: 0;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 18px;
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

.input-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input {
  background-color: #f8f9fa;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px 12px;
  font-size: 15px;
}

.seq-input { flex-basis: 60px; text-align: center; }
.input-adornment { color: #303133; }
.tag-input { flex: 1; }

.modal-actions {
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
