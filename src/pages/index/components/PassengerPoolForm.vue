
<template>
  <view class="form-container">
    <h3 class="section-title">乘员名单录入池</h3>

    <!-- 方式一：单个表单添加 -->
    <view class="add-single-form">
        <input class="input-field" v-model="newPassenger.name" placeholder="姓名" />
        <input class="input-field" v-model="newPassenger.title_role" placeholder="职务/单位" />
        <button class="small-button primary" @click="addSinglePassenger">添加</button>
    </view>

    <!-- 方式二 & 三：批量操作 -->
    <view class="batch-actions">
        <button class="action-button" @click="openStaffLibrary">从内部库调取</button>
        <button class="action-button" @click="showPasteModal = true">批量粘贴导入</button>
    </view>

    <!-- 当前乘员列表 -->
    <view class="current-passengers">
        <view v-for="p in schedule.passenger_pool" :key="p.passenger_id" class="passenger-row">
            <text class="passenger-name">{{p.name}}</text>
            <text class="passenger-role">{{p.title_role}}</text>
            <button class="delete-passenger-btn" @click="deletePassenger(p.passenger_id)">删除</button>
        </view>
    </view>

    <!-- 内部库弹窗 -->
    <view class="modal" v-if="showStaffLibrary">
      <view class="modal-content">
        <h4 class="modal-title">选择要导入的常用人员</h4>
        <scroll-view scroll-y="true" style="height: 200px;">
            <checkbox-group @change="staffSelectionChange">
                <label class="checkbox-item" v-for="staff in availableStaff" :key="staff.name">
                    <checkbox :value="JSON.stringify(staff)" />
                    <text>{{ staff.name }} ({{ staff.title_role }})</text>
                </label>
            </checkbox-group>
        </scroll-view>
        <view class="modal-actions">
          <button class="small-button" @click="showStaffLibrary = false">取消</button>
          <button class="small-button primary" @click="importSelectedStaff">导入选中</button>
        </view>
      </view>
    </view>

    <!-- 批量粘贴弹窗 -->
    <view class="modal" v-if="showPasteModal">
        <view class="modal-content">
            <h4 class="modal-title">批量粘贴名单</h4>
            <textarea class="paste-textarea" v-model="pastedText" placeholder="每行一个姓名，或用逗号/空格分隔"></textarea>
            <view class="modal-actions">
                <button class="small-button" @click="showPasteModal = false">取消</button>
                <button class="small-button primary" @click="importPastedStaff">解析并导入</button>
            </view>
        </view>
    </view>

  </view>
</template>

<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../../store/activityStore.js';
import { DEFAULT_STAFF } from '../../../common/mockData.js';

const activityStore = useActivityStore();
const { currentDaySchedule: schedule } = storeToRefs(activityStore);

// --- 单个添加 ---
const newPassenger = ref({ name: '', title_role: '' });
const addSinglePassenger = () => {
  if (!newPassenger.value.name) {
    uni.showToast({ title: '请输入姓名', icon: 'none' });
    return;
  }
  activityStore.addPassenger({ ...newPassenger.value, level_tag: 3 });
  newPassenger.value = { name: '', title_role: '' };
};

const deletePassenger = (passengerId) => {
    uni.showModal({
        title: '确认删除',
        content: '确定要从名单中删除此人吗？',
        success: (res) => {
            if(res.confirm) {
                activityStore.deletePassenger(passengerId);
            }
        }
    });
}

// --- 从内部库调取 ---
const showStaffLibrary = ref(false);
const availableStaff = ref([]);
let selectedStaff = [];

const openStaffLibrary = () => {
    const existingNames = schedule.value.passenger_pool.map(p => p.name);
    availableStaff.value = DEFAULT_STAFF.filter(s => !existingNames.includes(s.name));
    showStaffLibrary.value = true;
};

const staffSelectionChange = (e) => {
    selectedStaff = e.detail.value.map(item => JSON.parse(item));
};

const importSelectedStaff = () => {
  selectedStaff.forEach(staff => activityStore.addPassenger(staff));
  showStaffLibrary.value = false;
  uni.showToast({ title: `成功导入 ${selectedStaff.length} 人`, icon: 'success' });
};

// --- 批量粘贴导入 ---
const showPasteModal = ref(false);
const pastedText = ref('');

const importPastedStaff = () => {
    if (!pastedText.value.trim()) return;
    const names = pastedText.value.trim().split(/[\n,，\s]+/);
    let importCount = 0;
    names.forEach(name => {
        if (name) {
            activityStore.addPassenger({ name, title_role: '待定', level_tag: 3 });
            importCount++;
        }
    });
    showPasteModal.value = false;
    pastedText.value = '';
    uni.showToast({ title: `成功导入 ${importCount} 人`, icon: 'success' });
}
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid #E4E7ED;
}
.add-single-form {
    display: flex;
    gap: 8px;
    margin-bottom: 15px;
}
.input-field { flex: 1; font-size: 14px; border: 1px solid #dcdfe6; border-radius: 4px; padding: 5px 10px; }
.small-button { font-size: 14px; line-height: 2.2; margin: 0; }
.primary { background-color: #C8102E; color: white; }

.batch-actions { display: flex; gap: 10px; margin-bottom: 15px; }
.action-button { flex: 1; font-size: 14px; }

.current-passengers { border-top: 1px solid #eee; margin-top: 15px; padding-top: 10px; }
.passenger-row { display: flex; align-items: center; padding: 5px 0; font-size: 14px; }
.passenger-name { font-weight: bold; width: 80px; }
.passenger-role { flex: 1; color: #606266; }
.delete-passenger-btn { font-size: 12px; color: #F56C6C; background: transparent; border: none; padding: 0 5px; margin: 0; line-height: 1.5; }

.modal { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 999; }
.modal-content { background-color: white; padding: 20px; border-radius: 8px; width: 85%; }
.modal-title { font-size: 16px; font-weight: bold; text-align: center; margin-bottom: 15px; }
.checkbox-item { display: block; padding: 8px; border-bottom: 1px solid #f5f5f5; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 15px; }

.paste-textarea { width: 100%; height: 100px; border: 1px solid #dcdfe6; border-radius: 4px; padding: 8px; box-sizing: border-box; }
</style>
