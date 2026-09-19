<template>
  <view class="placeholder-page">
    <view class="placeholder-card">
      <text class="placeholder-title">功能预留</text>
      <text class="placeholder-desc">第四个功能模块将在后续加入</text>
    </view>

    <text class="system-footer">System Build v2.3.2_release | L-Charged</text>
  </view>
</template>

<style scoped>
.placeholder-page {
  min-height: 100vh;
  padding: 14px;
  padding-bottom: 36px;
  background-color: #F8F9FA;
  box-sizing: border-box;
}

.placeholder-card {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 24px;
  background-color: #FFFFFF;
  border-radius: 10px;
  border-top: 4px solid #C8102E;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  box-sizing: border-box;
}

.placeholder-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.placeholder-desc {
  font-size: 14px;
  color: #909399;
  text-align: center;
  line-height: 1.6;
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
