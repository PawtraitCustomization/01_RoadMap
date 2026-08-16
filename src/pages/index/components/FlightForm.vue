
<template>
  <view class="form-container">
    <h3 class="section-title">基础信息</h3>
    
    <view class="form-item">
      <text class="label">名称</text>
      <input class="input-field" v-model="schedule.title" placeholder="请输入活动主题" @blur="handleTitleBlur" />
    </view>

    <view v-if="pendingCopySchedule" class="copy-modal-mask" @touchmove.stop.prevent>
      <view class="copy-modal">
        <view class="copy-modal-title">检测到同名活动</view>
        <view class="copy-modal-content">
          是否从 {{ pendingCopySchedule.date }} 的活动中复制车队与人员安排？
        </view>
        <view class="copy-modal-actions">
          <button class="copy-modal-btn cancel" @click="cancelCopyConfig">取消</button>
          <button class="copy-modal-btn confirm" @click="confirmCopyConfig">确认复制</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, toRaw } from 'vue';
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();
const schedule = computed(() => activityStore.currentDaySchedule);
const pendingCopySchedule = ref(null);

const handleTitleBlur = () => {
  const currentTitle = schedule.value.title;
  const currentDate = schedule.value.date;

  // 只有当标题不为空且日程中包含多个日程时才执行查找名称（同名活动可复制数据）
  if (!currentTitle || activityStore.state.schedules.length <= 1 || currentTitle == '名称（同名活动可复制数据）') {
    return;
  }

  // 使用 toRaw 获取原始对象数组，避免在代理上操作
  const rawSchedules = toRaw(activityStore.state.schedules);
  const match = rawSchedules.find(s => s.date !== currentDate && s.title === currentTitle);

  if (match) {
    pendingCopySchedule.value = match;
  }
};

const cancelCopyConfig = () => {
  console.log('[FlightForm] 取消复制按钮已触发');
  pendingCopySchedule.value = null;
};

const confirmCopyConfig = () => {
  console.log('[FlightForm] 确认复制按钮已触发，来源日期:', pendingCopySchedule.value?.date);

  if (!pendingCopySchedule.value) {
    return;
  }

  try {
    activityStore.findAndCopyConfigs(pendingCopySchedule.value);
    pendingCopySchedule.value = null;
    uni.showToast({ title: '配置已复制', icon: 'success' });
  } catch (error) {
    console.error('[FlightForm] 复制配置失败:', error);
    uni.showToast({ title: '复制失败', icon: 'none' });
  }
};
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
.input-field {
  flex: 1;
  font-size: 14px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 5px 10px;
  background-color: #fff;
}

.copy-modal-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.55);
}

.copy-modal {
  width: 310px;
  overflow: hidden;
  border-radius: 10px;
  background-color: #fff;
}

.copy-modal-title {
  padding: 28px 24px 12px;
  text-align: center;
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.copy-modal-content {
  padding: 0 28px 28px;
  text-align: center;
  line-height: 1.5;
  font-size: 16px;
  color: #909399;
}

.copy-modal-actions {
  display: flex;
  border-top: 1px solid #ebeef5;
}

.copy-modal-btn {
  flex: 1;
  height: 54px;
  line-height: 54px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background-color: #fff;
  font-size: 16px;
}

.copy-modal-btn::after {
  border: 0;
}

.copy-modal-btn.cancel {
  color: #303133;
  border-right: 1px solid #ebeef5;
}

.copy-modal-btn.confirm {
  color: #576b95;
}
</style>
