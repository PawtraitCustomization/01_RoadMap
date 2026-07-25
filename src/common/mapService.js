// 定义后端 API 的基础 URL
// 在实际生产中，这个 URL 应该通过环境变量等方式配置
const BASE_URL = 'http://127.0.0.1:8000';

/**
 * 调用后端服务，获取真实路线规划数据
 * @param {Array<string>} points - 包含地点名称的数组
 * @returns {Promise<Array<object>>} - 返回一个 Promise，成功时解析为路线数据数组，失败时拒绝
 */
export function fetchRouteData(points) {
  return new Promise((resolve, reject) => {
    // 检查输入是否有效
    if (!points || points.length < 2) {
      return reject(new Error('至少需要两个地点才能计算路线。'));
    }

    // 调用 uni-app 的网络请求 API
    uni.request({
      url: `${BASE_URL}/api/v1/route/calculate`,
      method: 'POST',
      header: {
        'content-type': 'application/json'
      },
      data: {
        points: points
      },
      success: (res) => {
        // 检查后端返回的数据结构是否符合预期
        if (res.statusCode === 200 && res.data && res.data.code === 0) {
          // 请求成功，返回核心数据
          resolve(res.data.data);
        } else {
          // 后端返回业务错误或 HTTP 状态码不为 200
          const errorMessage = res.data && res.data.detail ? res.data.detail : '路线计算服务返回错误';
          reject(new Error(errorMessage));
        }
      },
      fail: (err) => {
        // 网络请求本身失败（例如，后端服务未启动）
        console.error('请求后端路线计算服务失败:', err);
        reject(new Error('无法连接到路线计算服务，请检查后端是否已启动。'));
      }
    });
  });
}
