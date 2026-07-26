
<template>
  <view class="form-container">
    <h3 class="section-title">基础信息</h3>
    
    <view class="form-item">
      <text class="label">活动名称</text>
      <input class="input-field" v-model="schedule.title" placeholder="请输入活动主题" @blur="handleTitleBlur" />
    </view>
  </view>
</template>

<script setup>
import { computed, toRaw } from 'vue';
import { useActivityStore } from '../../../store/activityStore.js';

const activityStore = useActivityStore();
const schedule = computed(() => activityStore.currentDaySchedule);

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
</style>
