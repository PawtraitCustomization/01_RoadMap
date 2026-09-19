<template>
  <view class="summary-page">
    <view class="header-card">
      <view>
        <text class="page-title">乘车大表</text>
        <text class="page-subtitle">
          第 {{ activityStore.currentDayNumber }} 天 | {{ currentSchedule?.date || '未选择日期' }}
        </text>
      </view>
      <button class="primary-btn" @click="copyMainFleetWorkforce">
        复制主车队行程-文字
      </button>
      <button class="poster-btn" @click="handleGeneratePoster">
        生成主车队行程-长图
      </button>
      <button class="poster-btn" @click="copyLicensePlates">
        复制主车队车牌
      </button>
    </view>

    <view v-if="currentSchedule" class="content-area">
      <view class="section-card">
        <view class="section-header main">
          <view>
            <text class="section-title">主车队总览</text>
            <text class="section-desc">展示主车队车辆、乘员与公共行程动线</text>
          </view>
          <text class="count-tag">{{ mainFleet.length }} 辆</text>
        </view>

        <view class="route-preview">
          <text class="route-label">主车队动线</text>
          <text class="route-text">{{ formatRoutePreview(currentSchedule.main_route) }}</text>
        </view>

        <view v-if="mainFleet.length > 0" class="vehicle-list">
          <view v-for="vehicle in mainFleet" :key="vehicle.vehicle_id" class="vehicle-card">
            <view class="vehicle-header">
              <view class="vehicle-title-wrap">
                <text class="vehicle-title">{{ getVehicleRemark(vehicle) }}</text>
                <text class="vehicle-model">({{ vehicle.model_name || '车型待定' }})</text>
                <text v-if="vehicle.vip_tag" class="vip-tag">{{ vehicle.vip_tag }}</text>
              </view>
            </view>

            <view class="info-block">
              <text class="info-line">司机：{{ vehicle.driver_name || '未指定' }} {{ vehicle.driver_phone || '无' }}</text>
            </view>

            <view class="passenger-block">
              <text class="block-label">乘员</text>
              <view v-if="getPassengerNames(vehicle).length > 0" class="passenger-tags">
                <text
                  v-for="(name, passengerIndex) in getPassengerNames(vehicle)"
                  :key="`${vehicle.vehicle_id}_main_${passengerIndex}`"
                  class="passenger-tag"
                >{{ name }}</text>
              </view>
              <text v-else class="empty-text">暂无乘员</text>
            </view>
          </view>
        </view>

        <view v-else class="empty-state">
          <text>暂无主车队车辆</text>
        </view>
      </view>

      <view class="section-card">
        <view class="section-header independent">
          <view>
            <text class="section-title">工作车总览</text>
            <text class="section-desc">展示工作车车辆、乘员与专属行程动线</text>
          </view>
          <text class="count-tag">{{ independentFleet.length }} 辆</text>
        </view>

        <view v-if="independentFleet.length > 0" class="vehicle-list">
          <view v-for="vehicle in independentFleet" :key="vehicle.vehicle_id" class="vehicle-card independent-card">
            <view class="vehicle-header">
              <view class="vehicle-title-wrap">
                <text class="vehicle-title">{{ getVehicleRemark(vehicle) }}</text>
                <text class="vehicle-model">({{ vehicle.model_name || '车型待定' }})</text>
                <text v-if="vehicle.vip_tag" class="vip-tag independent-tag">{{ vehicle.vip_tag }}</text>
              </view>
              <view class="vehicle-actions">
                <button class="mini-btn" @click="copyIndependentWorkforce(vehicle)">
                  复制本车行程
                </button>
                <button class="mini-btn" @click="handleGenerateIndependentPoster(vehicle)">
                  生成本车行程长图
                </button>
              </view>
            </view>

            <view class="route-preview inner">
              <text class="route-label">本车专属动线</text>
              <text class="route-text">{{ formatRoutePreview(vehicle.independent_route) }}</text>
            </view>

            <view class="info-block">
              <text class="info-line">司机：{{ vehicle.driver_name || '未指定' }} {{ vehicle.driver_phone || '无' }}</text>
            </view>

            <view class="passenger-block">
              <text class="block-label">乘员</text>
              <view v-if="getPassengerNames(vehicle).length > 0" class="passenger-tags">
                <text
                  v-for="(name, passengerIndex) in getPassengerNames(vehicle)"
                  :key="`${vehicle.vehicle_id}_independent_${passengerIndex}`"
                  class="passenger-tag"
                >{{ name }}</text>
              </view>
              <text v-else class="empty-text">暂无乘员</text>
            </view>
          </view>
        </view>

        <view v-else class="empty-state">
          <text>暂无独立工作车</text>
        </view>
      </view>
    </view>

    <view v-else class="empty-state page-empty">
      <text>请先选择或创建一个日程</text>
    </view>

    <text class="system-footer">System Build v3.0_release | L-Charged</text>
    <canvas type="2d" id="posterCanvas" class="hidden-canvas"></canvas>
  </view>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick } from 'vue';
import { onShareAppMessage } from '@dcloudio/uni-app';
import { storeToRefs } from 'pinia';
import { useActivityStore } from '../../store/activityStore.js';
import { getVehicleRemark } from '../../common/vehicleFormatter.js';
import { createShareAppMessage } from '../../common/shareConfig.js';
import {
  formatIndependentVehicleWorkforce,
  formatMainFleetWorkforce,
} from '../../common/workforceFormatter.js';
import {
  POSTER_CONFIG,
  calculatePosterHeight,
  calculateVehicleCardHeight,
  drawRoundRect,
  drawTextWithWrap,
  estimateWrappedLineCount,
  formatPosterRoutePoint,
  getPassengerNames as getPosterPassengerNames,
  warnIfCanvasTooTall,
} from '../../utils/canvasHelper.js';

const activityStore = useActivityStore();
const { currentDaySchedule: currentSchedule } = storeToRefs(activityStore);
const instance = getCurrentInstance();

onShareAppMessage(() => createShareAppMessage());

const sortedFleet = computed(() => {
  const fleet = currentSchedule.value?.fleet || [];
  return [...fleet];
});

const mainFleet = computed(() => {
  return sortedFleet.value.filter(vehicle => (vehicle.fleet_group || 'main_fleet') === 'main_fleet');
});

const independentFleet = computed(() => {
  return sortedFleet.value.filter(vehicle => vehicle.fleet_group === 'independent');
});

const getPassengerNames = (vehicle) => {
  const passengerIds = Array.isArray(vehicle.assigned_passenger_ids) ? vehicle.assigned_passenger_ids : [];
  const passengers = currentSchedule.value?.passenger_pool || [];
  return passengerIds.map((passengerId) => {
    const passenger = passengers.find(item => item.passenger_id === passengerId);
    return passenger ? passenger.name : '未知';
  });
};

const formatRoutePreview = (route) => {
  const points = Array.isArray(route?.points) ? route.points.filter(point => point?.name || point?.time) : [];
  if (points.length === 0) return '未规划';
  return points.map((point) => {
    const time = point.time || '时间待定';
    const name = point.name || '地点待定';
    return `[${time}] ${name}`;
  }).join(' -> ');
};

const copyToClipboard = (content) => {
  uni.setClipboardData({
    data: content,
    success: () => {
      uni.showToast({ title: '已复制到剪贴板', icon: 'success', duration: 2000 });
    },
    fail: () => {
      uni.showToast({ title: '复制失败', icon: 'none', duration: 2000 });
    },
  });
};

const copyMainFleetWorkforce = () => {
  if (!currentSchedule.value || mainFleet.value.length === 0) {
    uni.showToast({ title: '暂无主车队车辆', icon: 'none' });
    return;
  }
  copyToClipboard(formatMainFleetWorkforce(currentSchedule.value));
};

const copyIndependentWorkforce = (vehicle) => {
  if (!currentSchedule.value || !vehicle) return;
  copyToClipboard(formatIndependentVehicleWorkforce(vehicle, currentSchedule.value));
};

const copyLicensePlates = () => {
  const licensePlates = sortedFleet.value
    .map(vehicle => vehicle.license_plate?.trim())
    .filter(Boolean);

  if (licensePlates.length === 0) {
    uni.showToast({ title: '暂无车牌号', icon: 'none' });
    return;
  }

  copyToClipboard(licensePlates.join(','));
};

const getPosterCanvasNode = () => {
  return new Promise((resolve, reject) => {
    if (!instance?.proxy) {
      reject(new Error('页面实例未初始化，无法获取 Canvas 节点'));
      return;
    }

    uni.createSelectorQuery()
      .in(instance.proxy)
      .select('#posterCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvasInfo = res && res[0];
        if (!canvasInfo || !canvasInfo.node) {
          reject(new Error('未获取到海报 Canvas 节点'));
          return;
        }
        resolve(canvasInfo.node);
      });
  });
};

const setCanvasFont = (ctx, size, weight = 'normal', color = POSTER_CONFIG.textColor, align = 'left') => {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
};

const drawPosterHeader = (ctx, width, title = '行程计划表') => {
  ctx.fillStyle = POSTER_CONFIG.primaryColor;
  ctx.fillRect(0, 0, width, POSTER_CONFIG.headerHeight);

  setCanvasFont(ctx, 30, 'bold', '#FFFFFF', 'center');
  ctx.textBaseline = 'middle';
  ctx.fillText(title, width / 2, POSTER_CONFIG.headerHeight / 2);
  ctx.textBaseline = 'top';
};

const drawPosterSubHeader = (ctx, schedule, width) => {
  const y = POSTER_CONFIG.headerHeight + 18;
  const now = new Date();
  const issuedTime = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(item => String(item).padStart(2, '0'))
    .join(':');

  setCanvasFont(ctx, 22, 'normal', POSTER_CONFIG.textColor, 'left');
  ctx.fillText(schedule.date || '日期待定', POSTER_CONFIG.paddingX, y);

  setCanvasFont(ctx, 20, 'normal', POSTER_CONFIG.mutedColor, 'right');
  ctx.fillText(`签发时间：${issuedTime}`, width - POSTER_CONFIG.paddingX, y + 2);

  ctx.strokeStyle = POSTER_CONFIG.borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(POSTER_CONFIG.paddingX, POSTER_CONFIG.headerHeight + POSTER_CONFIG.subHeaderHeight);
  ctx.lineTo(width - POSTER_CONFIG.paddingX, POSTER_CONFIG.headerHeight + POSTER_CONFIG.subHeaderHeight);
  ctx.stroke();
};

const drawPosterTimeline = (ctx, route, startY) => {
  const points = Array.isArray(route?.points) ? route.points : [];
  if (points.length === 0) return startY;

  let y = startY;
  const axisX = POSTER_CONFIG.paddingX + 12;
  const textX = axisX + 38;
  const textMaxWidth = POSTER_CONFIG.width - textX - POSTER_CONFIG.paddingX;

  points.forEach((point, index) => {
    const routePoint = formatPosterRoutePoint(point);
    const dotY = y + 8;

    if (index < points.length - 1) {
      ctx.strokeStyle = POSTER_CONFIG.primaryColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(axisX, dotY + 10);
      ctx.lineTo(axisX, dotY + 54);
      ctx.stroke();
    }

    ctx.fillStyle = POSTER_CONFIG.primaryColor;
    ctx.beginPath();
    ctx.arc(axisX, dotY, 7, 0, Math.PI * 2);
    ctx.fill();

    setCanvasFont(ctx, 23, 'bold', POSTER_CONFIG.primaryColor, 'left');
    ctx.fillText(routePoint.time, textX, y);

    setCanvasFont(ctx, 23, 'normal', POSTER_CONFIG.textColor, 'left');
    const wrapResult = drawTextWithWrap(ctx, routePoint.name, textX + 104, y, textMaxWidth - 104, {
      lineHeight: 30,
      maxLines: 2,
    });
    y += Math.max(42, wrapResult.height) + POSTER_CONFIG.timelineGap;
  });

  return y;
};

const drawPosterVehicleCard = (ctx, vehicle, schedule, y) => {
  const cardX = POSTER_CONFIG.paddingX;
  const cardWidth = POSTER_CONFIG.width - POSTER_CONFIG.paddingX * 2;
  const innerX = cardX + POSTER_CONFIG.vehicleCardPadding;
  const innerWidth = cardWidth - POSTER_CONFIG.vehicleCardPadding * 2;
  const middleX = innerX
    + POSTER_CONFIG.vehicleNumberColumnWidth
    + POSTER_CONFIG.vehicleColumnGap;
  const middleWidth = innerWidth
    - POSTER_CONFIG.vehicleNumberColumnWidth
    - POSTER_CONFIG.vehicleMetaColumnWidth
    - POSTER_CONFIG.vehicleColumnGap * 3
    - POSTER_CONFIG.vehicleDividerWidth;
  const dividerX = middleX + middleWidth + POSTER_CONFIG.vehicleColumnGap;
  const metaX = dividerX
    + POSTER_CONFIG.vehicleDividerWidth
    + POSTER_CONFIG.vehicleColumnGap;
  const cardHeight = calculateVehicleCardHeight(vehicle, schedule, {
    maxTextWidth: middleWidth,
  });

  drawRoundRect(ctx, cardX, y, cardWidth, cardHeight, POSTER_CONFIG.vehicleCardRadius, {
    fillStyle: '#FFFFFF',
    strokeStyle: '#DDDDDD',
    lineWidth: 1,
  });

  const centerY = y + cardHeight / 2;

  setCanvasFont(ctx, 28, 'bold', POSTER_CONFIG.primaryColor, 'center');
  const remarkLineHeight = 34;
  const remarkLines = estimateWrappedLineCount(getVehicleRemark(vehicle), POSTER_CONFIG.vehicleNumberColumnWidth, 28, 2);
  const remarkY = centerY - (remarkLines * remarkLineHeight) / 2;
  drawTextWithWrap(
    ctx,
    getVehicleRemark(vehicle),
    innerX + POSTER_CONFIG.vehicleNumberColumnWidth / 2,
    remarkY,
    POSTER_CONFIG.vehicleNumberColumnWidth,
    { lineHeight: remarkLineHeight, maxLines: 2 },
  );
  ctx.textBaseline = 'top';

  const passengerText = `乘员：${getPosterPassengerNames(vehicle, schedule)}`;
  const passengerLineCount = estimateWrappedLineCount(passengerText, middleWidth, 28, 3);
  const middleLineHeight = 36;
  const middleGap = 10;
  const middleContentHeight = middleLineHeight + middleGap + passengerLineCount * middleLineHeight;
  const middleY = y + (cardHeight - middleContentHeight) / 2;

  setCanvasFont(ctx, 28, 'bold', POSTER_CONFIG.textColor, 'left');
  drawTextWithWrap(ctx, `司机：${vehicle.driver_name || '未指定'}`, middleX, middleY, middleWidth, {
    lineHeight: middleLineHeight,
    maxLines: 1,
  });
  setCanvasFont(ctx, 28, 'normal', POSTER_CONFIG.textColor, 'left');
  drawTextWithWrap(ctx, passengerText, middleX, middleY + middleLineHeight + middleGap, middleWidth, {
    lineHeight: middleLineHeight,
    maxLines: 3,
  });

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = POSTER_CONFIG.vehicleDividerWidth;
  ctx.beginPath();
  ctx.moveTo(dividerX, y + 18);
  ctx.lineTo(dividerX, y + cardHeight - 18);
  ctx.stroke();

  const metaCenterX = metaX + POSTER_CONFIG.vehicleMetaColumnWidth / 2;
  const metaLineHeight = 34;
  const metaGap = 12;
  const metaY = centerY - (metaLineHeight * 2 + metaGap) / 2;
  setCanvasFont(ctx, 26, 'bold', POSTER_CONFIG.textColor, 'center');
  drawTextWithWrap(ctx, vehicle.model_name || '车型待定', metaCenterX, metaY, POSTER_CONFIG.vehicleMetaColumnWidth, {
    lineHeight: metaLineHeight,
    maxLines: 1,
  });
  setCanvasFont(ctx, 26, 'normal', POSTER_CONFIG.textColor, 'center');
  drawTextWithWrap(ctx, vehicle.license_plate || '车牌待定', metaCenterX, metaY + metaLineHeight + metaGap, POSTER_CONFIG.vehicleMetaColumnWidth, {
    lineHeight: metaLineHeight,
    maxLines: 1,
  });

  return y + cardHeight + POSTER_CONFIG.vehicleCardGap;
};

const createMainFleetPosterSchedule = (schedule) => {
  const mainFleetOnly = Array.isArray(schedule.fleet)
    ? schedule.fleet.filter(vehicle => (vehicle.fleet_group || 'main_fleet') === 'main_fleet')
    : [];

  return {
    ...schedule,
    fleet: mainFleetOnly,
  };
};

const createIndependentVehiclePosterSchedule = (schedule, vehicle) => ({
  ...schedule,
  poster_title: `${getVehicleRemark(vehicle)}行程表`,
  main_route: vehicle.independent_route,
  fleet: [vehicle],
});

const exportCanvasToTempFile = (canvas, width, height) => {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas,
      x: 0,
      y: 0,
      width,
      height,
      destWidth: width,
      destHeight: height,
      fileType: 'png',
      quality: 1,
      success: (res) => resolve(res.tempFilePath),
      fail: reject,
    });
  });
};

const savePosterToAlbum = (tempFilePath) => {
  return new Promise((resolve, reject) => {
    uni.saveImageToPhotosAlbum({
      filePath: tempFilePath,
      success: resolve,
      fail: (error) => {
        const message = String(error?.errMsg || '');
        if (!message.includes('auth') && !message.includes('authorize') && !message.includes('deny')) {
          reject(error);
          return;
        }

        uni.showModal({
          title: '需要相册权限',
          content: '请开启保存到相册权限，以便导出排班长图。',
          confirmText: '去设置',
          success: (modalRes) => {
            if (!modalRes.confirm) {
              reject(new Error('用户取消相册授权'));
              return;
            }
            uni.openSetting({
              success: (settingRes) => {
                if (settingRes.authSetting['scope.writePhotosAlbum']) {
                  uni.saveImageToPhotosAlbum({
                    filePath: tempFilePath,
                    success: resolve,
                    fail: reject,
                  });
                } else {
                  reject(new Error('用户未开启相册权限'));
                }
              },
              fail: reject,
            });
          },
          fail: reject,
        });
      },
    });
  });
};

const renderPoster = (ctx, canvas, schedule, posterHeight, dpr) => {
  const width = POSTER_CONFIG.width;
  canvas.width = width * dpr;
  canvas.height = posterHeight * dpr;
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, posterHeight);

  drawPosterHeader(ctx, width, schedule.poster_title);
  drawPosterSubHeader(ctx, schedule, width);

  let y = POSTER_CONFIG.headerHeight + POSTER_CONFIG.subHeaderHeight + 26;
  y = drawPosterTimeline(ctx, schedule.main_route, y) + 12;

  const fleet = Array.isArray(schedule.fleet) ? [...schedule.fleet] : [];
  fleet.forEach((vehicle) => {
    y = drawPosterVehicleCard(ctx, vehicle, schedule, y);
  });

  setCanvasFont(ctx, 10, 'normal', POSTER_CONFIG.mutedColor, 'center');
  ctx.fillText('System Build v2.2.0_release', width / 2, posterHeight - 26);
};

const generateAndSavePoster = async (posterSchedule, errorContext) => {
  uni.showLoading({ title: '渲染中...', mask: true });
  try {
    if (!posterSchedule) {
      uni.showToast({ title: '暂无可生成数据', icon: 'none' });
      return;
    }

    await nextTick();
    const canvas = await getPosterCanvasNode();
    const ctx = canvas.getContext('2d');
    const dpr = uni.getSystemInfoSync().pixelRatio || 1;
    const posterHeight = calculatePosterHeight(posterSchedule);
    warnIfCanvasTooTall(posterHeight);

    renderPoster(ctx, canvas, posterSchedule, posterHeight, dpr);

    const tempFilePath = await exportCanvasToTempFile(canvas, POSTER_CONFIG.width, posterHeight);
    await savePosterToAlbum(tempFilePath);
    uni.showToast({ title: '长图已保存', icon: 'success' });
  } catch (error) {
    console.error(`[Summary] 生成${errorContext}行程长图失败:`, error);
    uni.showToast({ title: '生成失败', icon: 'none' });
  } finally {
    uni.hideLoading();
  }
};

const handleGeneratePoster = () => {
  const schedule = currentSchedule.value;
  return generateAndSavePoster(schedule ? createMainFleetPosterSchedule(schedule) : null, '主车队');
};

const handleGenerateIndependentPoster = (vehicle) => {
  const schedule = currentSchedule.value;
  const posterSchedule = schedule && vehicle
    ? createIndependentVehiclePosterSchedule(schedule, vehicle)
    : null;
  return generateAndSavePoster(posterSchedule, '工作车');
};
</script>

<style scoped>
.summary-page {
  min-height: 100vh;
  padding: 14px;
  padding-bottom: 32px;
  background-color: #F8F9FA;
  box-sizing: border-box;
}

.header-card,
.section-card,
.vehicle-card {
  background-color: #FFFFFF;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.header-card {
  padding: 16px;
  margin-bottom: 14px;
  border-left: 4px solid #C8102E;
}

.page-title,
.page-subtitle,
.section-title,
.section-desc,
.route-label,
.route-text,
.vehicle-title,
.vehicle-model,
.info-line,
.block-label,
.empty-text {
  display: block;
}

.page-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.page-subtitle {
  margin-top: 6px;
  font-size: 13px;
  color: #606266;
}

.primary-btn {
  width: 100%;
  height: 46px;
  line-height: 46px;
  margin: 16px 0 0;
  border-radius: 8px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 16px;
  font-weight: bold;
}

.content-area {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-card {
  padding: 14px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 2px solid #EBEEF5;
}

.section-header.main {
  border-bottom-color: #C8102E;
}

.section-header.independent {
  border-bottom-color: #E6A23C;
}

.section-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.section-desc {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.count-tag {
  flex-shrink: 0;
  align-self: flex-start;
  padding: 3px 8px;
  border-radius: 12px;
  background-color: #FDF6EC;
  color: #E6A23C;
  font-size: 12px;
}

.route-preview {
  padding: 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  background-color: #F8F9FA;
  border: 1px solid #EBEEF5;
}

.route-preview.inner {
  margin-top: 12px;
}

.route-label {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: bold;
  color: #C8102E;
}

.route-text {
  font-size: 13px;
  color: #303133;
  line-height: 1.6;
}

.vehicle-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vehicle-card {
  padding: 12px;
  border: 1px solid #EBEEF5;
}

.independent-card {
  border-left: 4px solid #E6A23C;
}

.vehicle-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.vehicle-title-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.vehicle-title {
  font-size: 17px;
  font-weight: bold;
  color: #303133;
}

.vehicle-model {
  font-size: 13px;
  color: #606266;
}

.vip-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background-color: #FDF6EC;
  color: #C8102E;
  font-size: 12px;
}

.independent-tag {
  color: #E6A23C;
}

.mini-btn {
  flex-shrink: 0;
  margin: 0;
  padding: 0 10px;
  height: 30px;
  line-height: 30px;
  border-radius: 15px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 12px;
}

.vehicle-actions {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}

.info-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
  margin-top: 10px;
  border-top: 1px solid #F2F6FC;
  border-bottom: 1px solid #F2F6FC;
}

.info-line {
  font-size: 14px;
  color: #303133;
  line-height: 1.5;
}

.passenger-block {
  padding-top: 10px;
}

.block-label {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: bold;
  color: #909399;
}

.passenger-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.passenger-tag {
  padding: 4px 8px;
  border-radius: 4px;
  background-color: #ECF5FF;
  color: #409EFF;
  font-size: 13px;
}

.empty-text {
  font-size: 13px;
  color: #909399;
}

.empty-state {
  padding: 32px 10px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.page-empty {
  background-color: #FFFFFF;
  border-radius: 10px;
}

.poster-btn {
  width: 100%;
  height: 46px;
  line-height: 46px;
  margin: 22px 0 0;
  border-radius: 8px;
  background-color: #C8102E;
  color: #FFFFFF;
  font-size: 16px;
  font-weight: bold;
}

.hidden-canvas {
  position: fixed;
  left: -9999px;
  top: 0;
  width: 750px;
  height: 1px;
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
