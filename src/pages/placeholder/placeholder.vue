<template>
  <view class="reporting-page">
    <view class="header-card">
      <text class="page-title">报送统计</text>
      <text class="page-subtitle">{{ schedule?.date || '未选择日期' }} | {{ schedule?.title || '未命名活动' }}</text>
    </view>

    <view class="event-switcher">
      <view class="section-heading-row">
        <text class="section-heading">报送场次</text>
        <button class="small-primary-btn" @click="openEventForm('add')">+ 新建场次</button>
      </view>

      <scroll-view v-if="reportingEvents.length > 0" scroll-x="true" class="event-scroll" :show-scrollbar="false">
        <view class="event-tabs">
          <button
            v-for="event in reportingEvents"
            :key="event.reporting_event_id"
            :class="['event-tab', { active: selectedEventId === event.reporting_event_id }]"
            @click="selectedEventId = event.reporting_event_id"
          >
            {{ event.name }}
          </button>
        </view>
      </scroll-view>
      <text v-else class="empty-hint">暂无报送场次，请先新建一个具体场次。</text>
    </view>

    <template v-if="currentEvent">
      <view class="event-toolbar">
        <view>
          <text class="event-name">{{ currentEvent.name }}</text>
          <text class="event-meta">本场车辆与工作餐独立统计</text>
        </view>
        <view class="toolbar-actions">
          <button class="text-action" @click="openEventForm('edit')">重命名</button>
          <button class="text-action danger" @click="confirmDeleteEvent">删除</button>
        </view>
      </view>

      <view class="section-card">
        <view class="section-title-row">
          <view>
            <text class="section-title">车辆报送</text>
            <text class="section-desc">调度车辆与常用保障车辆合并统计</text>
          </view>
          <view class="vehicle-count-wrap">
            <text class="vehicle-count">{{ selectedVehicles.length }} 辆</text>
            <text v-if="missingPlateCount > 0" class="missing-count">{{ missingPlateCount }} 辆待补车牌</text>
          </view>
        </view>

        <view v-if="selectedVehicles.length > 0" class="vehicle-tags">
          <view v-for="vehicle in selectedVehicles" :key="`${vehicle.source}_${vehicle.id}`" class="vehicle-tag">
            <text class="tag-remark">{{ vehicle.vehicle_remark }}</text>
            <text :class="['tag-plate', { missing: !vehicle.license_plate }]">
              {{ vehicle.license_plate || '车牌待补' }}
            </text>
          </view>
        </view>
        <text v-else class="empty-hint block">当前场次尚未选择车辆。</text>

        <view class="button-grid">
          <button class="secondary-btn" @click="openSupportForm('add')">添加车辆</button>
          <button class="secondary-btn" @click="openVehicleSelector">调整参与车辆</button>
          <button class="secondary-btn" @click="showPoolManager = true">管理常用车辆库</button>
          <button class="primary-btn" @click="copyVehicleReport">复制活动车牌</button>
        </view>
      </view>

      <view class="section-card">
        <view class="section-title-row">
          <view>
            <text class="section-title">工作餐统计</text>
            <text class="section-desc">按当前场次车辆和工作人员人数计算</text>
          </view>
          <view class="meal-total-wrap">
            <text class="meal-total-label">总人数</text>
            <text class="meal-total">{{ mealTotal }}</text>
          </view>
        </view>

        <view class="count-row">
          <view class="count-label-wrap">
            <text class="count-label">司机人数</text>
            <text :class="['mode-tag', currentEvent.driver_count_mode]">
              {{ currentEvent.driver_count_mode === 'manual' ? '手动' : '自动' }}
            </text>
          </view>
          <input
            class="count-input"
            type="number"
            maxlength="4"
            :value="driverCount"
            @input="handleDriverCountInput"
          />
        </view>
        <view v-if="currentEvent.driver_count_mode === 'manual'" class="restore-row">
          <text class="restore-note">车辆变化不会覆盖当前手动值</text>
          <button class="restore-btn" @click="restoreDriverAuto">恢复自动</button>
        </view>

        <view v-for="field in mealFields" :key="field.key" class="count-row">
          <view class="count-label-wrap vertical">
            <text class="count-label">{{ field.label }}</text>
            <text v-if="field.key === 'other_units'" class="field-note">不含上方已按车辆计算的司机</text>
          </view>
          <input
            class="count-input"
            type="number"
            maxlength="4"
            :value="currentEvent.meal_counts[field.key]"
            @input="handleMealCountInput(field.key, $event)"
          />
        </view>

        <button class="primary-btn full" @click="copyMealReport">复制工作餐统计</button>
      </view>
    </template>

    <text class="system-footer">System Build v3.0_release | L-Charged</text>

    <view v-if="showEventForm" class="modal-mask" @click.self="closeEventForm">
      <view class="modal-panel" @click.stop>
        <text class="modal-title">{{ eventFormMode === 'add' ? '新建报送场次' : '重命名场次' }}</text>
        <text class="form-label">场次名称</text>
        <input class="form-input" v-model="eventNameDraft" maxlength="30" placeholder="例如：机场迎接" />
        <view class="modal-actions">
          <button class="cancel-btn" @click="closeEventForm">取消</button>
          <button class="save-btn" @click="saveEventForm">保存</button>
        </view>
      </view>
    </view>

    <view v-if="showVehicleSelector" class="modal-mask" @click.self="showVehicleSelector = false">
      <view class="modal-panel tall" @click.stop>
        <text class="modal-title">调整参与车辆</text>
        <scroll-view scroll-y="true" class="modal-scroll">
          <text class="group-title">活动调度车辆</text>
          <checkbox-group @change="handleFleetSelectionChange">
            <label v-for="vehicle in schedule.fleet" :key="vehicle.vehicle_id" class="check-row">
              <checkbox :value="vehicle.vehicle_id" :checked="draftFleetIds.includes(vehicle.vehicle_id)" color="#C8102E" />
              <view class="check-info">
                <text>{{ getVehicleRemark(vehicle) }}</text>
                <text class="check-sub">{{ vehicle.license_plate || '车牌待补' }}</text>
              </view>
            </label>
          </checkbox-group>
          <text v-if="schedule.fleet.length === 0" class="empty-hint block">暂无调度车辆</text>

          <text class="group-title support">常用保障车辆</text>
          <checkbox-group @change="handleSupportSelectionChange">
            <label v-for="vehicle in supportVehiclePool" :key="vehicle.support_vehicle_id" class="check-row">
              <checkbox :value="vehicle.support_vehicle_id" :checked="draftSupportIds.includes(vehicle.support_vehicle_id)" color="#C8102E" />
              <view class="check-info">
                <text>{{ vehicle.vehicle_remark }}</text>
                <text class="check-sub">{{ vehicle.license_plate || '车牌待补' }}</text>
              </view>
            </label>
          </checkbox-group>
          <text v-if="supportVehiclePool.length === 0" class="empty-hint block">暂无常用保障车辆</text>
        </scroll-view>
        <view class="modal-actions">
          <button class="cancel-btn" @click="showVehicleSelector = false">取消</button>
          <button class="save-btn" @click="saveVehicleSelection">保存</button>
        </view>
      </view>
    </view>

    <view v-if="showSupportForm" class="modal-mask" @click.self="closeSupportForm">
      <view class="modal-panel" @click.stop>
        <text class="modal-title">{{ supportFormMode === 'add' ? '添加常用车辆' : '编辑常用车辆' }}</text>
        <text class="form-label">车辆备注</text>
        <input class="form-input" v-model="supportForm.vehicle_remark" maxlength="20" placeholder="例如：外方1车" />
        <text class="form-label second">车牌号</text>
        <input class="form-input" v-model="supportForm.license_plate" maxlength="12" placeholder="可暂不填写" />
        <view class="modal-actions">
          <button class="cancel-btn" @click="closeSupportForm">取消</button>
          <button class="save-btn" @click="saveSupportVehicle">保存</button>
        </view>
      </view>
    </view>

    <view v-if="showPoolManager" class="modal-mask" @click.self="showPoolManager = false">
      <view class="modal-panel tall" @click.stop>
        <text class="modal-title">常用保障车辆库</text>
        <scroll-view scroll-y="true" class="modal-scroll">
          <view v-for="vehicle in supportVehiclePool" :key="vehicle.support_vehicle_id" class="manage-row">
            <view class="manage-info">
              <text class="manage-name">{{ vehicle.vehicle_remark }}</text>
              <text class="check-sub">{{ vehicle.license_plate || '车牌待补' }}</text>
            </view>
            <button class="mini-action" @click="openSupportForm('edit', vehicle)">编辑</button>
            <button class="mini-action danger" @click="confirmDeleteSupportVehicle(vehicle)">删除</button>
          </view>
          <text v-if="supportVehiclePool.length === 0" class="empty-hint block">暂无常用保障车辆</text>
        </scroll-view>
        <button class="single-close-btn" @click="showPoolManager = false">关闭</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { onShareAppMessage } from '@dcloudio/uni-app';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../store/activityStore.js';
import { getVehicleRemark } from '../../common/vehicleFormatter.js';
import { createShareAppMessage } from '../../common/shareConfig.js';
import {
  WORK_MEAL_FIELDS,
  formatVehicleReport,
  formatWorkMealReport,
  getEffectiveDriverCount,
  getReportingEventVehicles,
  getWorkMealTotal,
} from '../../common/reportingUtils.js';

const activityStore = useActivityStore();
const { currentDaySchedule: schedule, supportVehiclePool } = storeToRefs(activityStore);

onShareAppMessage(() => createShareAppMessage());

const selectedEventId = ref('');
const showEventForm = ref(false);
const eventFormMode = ref('add');
const eventNameDraft = ref('');
const showVehicleSelector = ref(false);
const draftFleetIds = ref([]);
const draftSupportIds = ref([]);
const showSupportForm = ref(false);
const supportFormMode = ref('add');
const editingSupportVehicleId = ref('');
const supportForm = reactive({ vehicle_remark: '', license_plate: '' });
const showPoolManager = ref(false);
const mealFields = WORK_MEAL_FIELDS;

const reportingEvents = computed(() => schedule.value?.reporting_events || []);
const currentEvent = computed(() => reportingEvents.value.find(event => event.reporting_event_id === selectedEventId.value) || null);
const selectedVehicles = computed(() => {
  if (!schedule.value || !currentEvent.value) return [];
  return getReportingEventVehicles(schedule.value, supportVehiclePool.value, currentEvent.value);
});
const missingPlateCount = computed(() => selectedVehicles.value.filter(vehicle => !vehicle.license_plate).length);
const driverCount = computed(() => getEffectiveDriverCount(currentEvent.value, selectedVehicles.value.length));
const mealTotal = computed(() => getWorkMealTotal(currentEvent.value, selectedVehicles.value.length));

watch(reportingEvents, (events) => {
  if (!events.some(event => event.reporting_event_id === selectedEventId.value)) {
    selectedEventId.value = events[0]?.reporting_event_id || '';
  }
}, { immediate: true, deep: true });

watch(() => schedule.value?.activity_id, () => {
  selectedEventId.value = reportingEvents.value[0]?.reporting_event_id || '';
});

const showResultToast = (result) => {
  if (result?.success) return true;
  uni.showToast({ title: result?.message || '操作失败', icon: 'none', duration: 2500 });
  return false;
};

const copyText = (content) => {
  uni.setClipboardData({
    data: content,
    success: () => uni.showToast({ title: '已复制到剪贴板', icon: 'success' }),
    fail: () => uni.showToast({ title: '复制失败', icon: 'none' }),
  });
};

const openEventForm = (mode) => {
  eventFormMode.value = mode;
  eventNameDraft.value = mode === 'edit' ? currentEvent.value?.name || '' : '';
  showEventForm.value = true;
};
const closeEventForm = () => { showEventForm.value = false; eventNameDraft.value = ''; };
const saveEventForm = () => {
  const result = eventFormMode.value === 'add'
    ? activityStore.addReportingEvent(eventNameDraft.value)
    : activityStore.renameReportingEvent(selectedEventId.value, eventNameDraft.value);
  if (!showResultToast(result)) return;
  if (result.eventId) selectedEventId.value = result.eventId;
  closeEventForm();
};

const confirmDeleteEvent = () => {
  uni.showModal({
    title: '确认删除',
    content: `确定删除“${currentEvent.value.name}”及其报送和工作餐数据吗？`,
    confirmColor: '#C8102E',
    success: (res) => { if (res.confirm) activityStore.deleteReportingEvent(selectedEventId.value); },
  });
};

const openVehicleSelector = () => {
  draftFleetIds.value = [...currentEvent.value.selected_fleet_vehicle_ids];
  draftSupportIds.value = [...currentEvent.value.selected_support_vehicle_ids];
  showVehicleSelector.value = true;
};
const handleFleetSelectionChange = (event) => { draftFleetIds.value = event.detail?.value || []; };
const handleSupportSelectionChange = (event) => { draftSupportIds.value = event.detail?.value || []; };
const saveVehicleSelection = () => {
  const result = activityStore.updateReportingEventVehicles(selectedEventId.value, draftFleetIds.value, draftSupportIds.value);
  if (!showResultToast(result)) return;
  showVehicleSelector.value = false;
};

const openSupportForm = (mode, vehicle = null) => {
  if (mode === 'edit') showPoolManager.value = false;
  supportFormMode.value = mode;
  editingSupportVehicleId.value = vehicle?.support_vehicle_id || '';
  supportForm.vehicle_remark = vehicle?.vehicle_remark || '';
  supportForm.license_plate = vehicle?.license_plate || '';
  showSupportForm.value = true;
};
const closeSupportForm = () => {
  showSupportForm.value = false;
  editingSupportVehicleId.value = '';
  supportForm.vehicle_remark = '';
  supportForm.license_plate = '';
};
const saveSupportVehicle = () => {
  const result = supportFormMode.value === 'add'
    ? activityStore.addSupportVehicle({ ...supportForm }, selectedEventId.value)
    : activityStore.updateSupportVehicle(editingSupportVehicleId.value, { ...supportForm });
  if (!showResultToast(result)) return;
  closeSupportForm();
};

const confirmDeleteSupportVehicle = (vehicle) => {
  const usages = activityStore.getSupportVehicleUsages(vehicle.support_vehicle_id);
  if (usages.length > 0) {
    const usageText = usages.map(item => `${item.date} ${item.eventName}`).join('、');
    uni.showModal({ title: '车辆正在使用', content: `请先从以下场次取消该车辆：${usageText}`, showCancel: false });
    return;
  }
  uni.showModal({
    title: '确认删除',
    content: `确定从常用车辆库删除“${vehicle.vehicle_remark}”吗？`,
    confirmColor: '#C8102E',
    success: (res) => { if (res.confirm) activityStore.deleteSupportVehicle(vehicle.support_vehicle_id); },
  });
};

const copyVehicleReport = () => copyText(formatVehicleReport(currentEvent.value, selectedVehicles.value));
const handleDriverCountInput = (event) => activityStore.setReportingDriverCount(selectedEventId.value, event.detail?.value);
const restoreDriverAuto = () => activityStore.restoreReportingDriverAuto(selectedEventId.value);
const handleMealCountInput = (key, event) => activityStore.updateReportingMealCount(selectedEventId.value, key, event.detail?.value);
const copyMealReport = () => copyText(formatWorkMealReport(currentEvent.value, selectedVehicles.value.length));
</script>

<style scoped>
.reporting-page { min-height: 100vh; padding: 14px 14px 36px; background-color: #F8F9FA; box-sizing: border-box; }
.header-card, .event-switcher, .event-toolbar, .section-card { margin-bottom: 12px; padding: 14px; border-radius: 10px; background-color: #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,.05); }
.header-card { border-left: 4px solid #C8102E; }
.page-title,.page-subtitle,.section-heading,.event-name,.event-meta,.section-title,.section-desc,.vehicle-count,.missing-count,.tag-remark,.tag-plate,.meal-total-label,.meal-total,.count-label,.field-note,.form-label,.group-title,.manage-name { display: block; }
.page-title { font-size: 20px; font-weight: bold; color: #303133; }
.page-subtitle { margin-top: 6px; font-size: 13px; color: #606266; }
.section-heading-row,.section-title-row,.event-toolbar,.count-row,.restore-row,.manage-row,.modal-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.section-heading { font-size: 16px; font-weight: bold; color: #303133; }
.small-primary-btn { margin: 0; padding: 0 12px; height: 32px; line-height: 32px; border-radius: 16px; background: #C8102E; color: #fff; font-size: 12px; }
.event-scroll { margin-top: 12px; white-space: nowrap; }
.event-tabs { display: inline-flex; gap: 10px; min-width: 100%; }
.event-tab { margin: 0; padding: 0 16px; height: 38px; line-height: 38px; border: 1px solid #DCDFE6; border-radius: 19px; background: #fff; color: #303133; font-size: 14px; }
.event-tab.active { border-color: #C8102E; background: #C8102E; color: #fff; font-weight: bold; }
.empty-hint { font-size: 13px; color: #909399; line-height: 1.6; }
.empty-hint.block { display: block; padding: 16px 0; text-align: center; }
.event-name { font-size: 18px; font-weight: bold; color: #303133; }
.event-meta { margin-top: 4px; font-size: 12px; color: #909399; }
.toolbar-actions { display: flex; gap: 8px; }
.text-action { margin: 0; padding: 0 10px; height: 30px; line-height: 30px; border-radius: 4px; background: #ECF5FF; color: #409EFF; font-size: 12px; }
.text-action.danger { background: #FEF0F0; color: #F56C6C; }
.section-title-row { align-items: flex-start; padding-bottom: 12px; border-bottom: 1px solid #EBEEF5; }
.section-title { font-size: 17px; font-weight: bold; color: #303133; }
.section-desc { margin-top: 4px; font-size: 12px; color: #909399; }
.vehicle-count-wrap,.meal-total-wrap { text-align: right; flex-shrink: 0; }
.vehicle-count { font-size: 18px; font-weight: bold; color: #C8102E; }
.missing-count { margin-top: 3px; font-size: 11px; color: #E6A23C; }
.vehicle-tags { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 0; }
.vehicle-tag { padding: 7px 10px; border-radius: 6px; border: 1px solid #EBEEF5; background: #F8F9FA; }
.tag-remark { font-size: 13px; font-weight: bold; color: #303133; }
.tag-plate { margin-top: 3px; font-size: 12px; color: #606266; }
.tag-plate.missing { color: #E6A23C; }
.button-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 4px; }
.secondary-btn,.primary-btn { margin: 0; height: 40px; line-height: 40px; border-radius: 6px; font-size: 13px; }
.secondary-btn { border: 1px solid #DCDFE6; background: #F4F4F5; color: #606266; }
.primary-btn { background: #C8102E; color: #fff; }
.primary-btn.full { width: 100%; margin-top: 16px; font-size: 15px; }
.meal-total-label { font-size: 11px; color: #909399; }
.meal-total { margin-top: 2px; font-size: 25px; font-weight: bold; color: #C8102E; }
.count-row { min-height: 50px; border-bottom: 1px solid #F2F6FC; }
.count-label-wrap { flex: 1; display: flex; align-items: center; gap: 8px; }
.count-label-wrap.vertical { display: block; }
.count-label { font-size: 14px; color: #303133; }
.field-note { margin-top: 3px; font-size: 10px; color: #E6A23C; }
.mode-tag { padding: 2px 6px; border-radius: 8px; font-size: 10px; }
.mode-tag.auto { background: #F0F9EB; color: #67C23A; }
.mode-tag.manual { background: #FDF6EC; color: #E6A23C; }
.count-input { width: 86px; height: 34px; padding: 0 10px; border: 1px solid #DCDFE6; border-radius: 5px; background: #F8F9FA; text-align: right; font-size: 15px; box-sizing: border-box; }
.restore-row { padding: 8px 0; border-bottom: 1px solid #F2F6FC; }
.restore-note { font-size: 11px; color: #909399; }
.restore-btn { margin: 0; padding: 0 10px; height: 28px; line-height: 28px; border-radius: 14px; background: #FDF6EC; color: #E6A23C; font-size: 11px; }
.modal-mask { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 18px; background: rgba(0,0,0,.5); box-sizing: border-box; }
.modal-panel { width: 100%; max-width: 400px; padding: 20px; border-radius: 10px; background: #fff; box-sizing: border-box; }
.modal-panel.tall { max-height: 78vh; display: flex; flex-direction: column; }
.modal-title { display: block; margin-bottom: 18px; text-align: center; font-size: 18px; font-weight: bold; color: #303133; }
.form-label { margin-bottom: 8px; font-size: 13px; font-weight: bold; color: #606266; }
.form-label.second { margin-top: 14px; }
.form-input { height: 42px; padding: 0 12px; border: 1px solid #DCDFE6; border-radius: 6px; background: #F8F9FA; font-size: 15px; box-sizing: border-box; }
.modal-scroll { flex: 1; min-height: 220px; max-height: 52vh; }
.modal-actions { margin-top: 18px; }
.cancel-btn,.save-btn { flex: 1; margin: 0; height: 42px; line-height: 42px; border-radius: 6px; font-size: 15px; }
.cancel-btn,.single-close-btn { background: #F4F4F5; color: #606266; }
.save-btn { background: #C8102E; color: #fff; }
.single-close-btn { width: 100%; margin: 16px 0 0; }
.group-title { margin: 4px 0 8px; font-size: 13px; font-weight: bold; color: #303133; }
.group-title.support { margin-top: 18px; }
.check-row { display: flex; align-items: center; gap: 10px; min-height: 48px; border-bottom: 1px solid #F2F6FC; }
.check-info { flex: 1; font-size: 14px; color: #303133; }
.check-sub { display: block; margin-top: 3px; font-size: 11px; color: #909399; }
.manage-row { min-height: 58px; border-bottom: 1px solid #F2F6FC; }
.manage-info { flex: 1; min-width: 0; }
.manage-name { font-size: 14px; color: #303133; }
.mini-action { flex-shrink: 0; margin: 0; padding: 0 8px; height: 28px; line-height: 28px; border-radius: 4px; background: #ECF5FF; color: #409EFF; font-size: 11px; }
.mini-action.danger { background: #FEF0F0; color: #F56C6C; }
.system-footer { display: block; margin-top: 28px; text-align: center; font-size: 10px; color: #BFC2CC; }
</style>
