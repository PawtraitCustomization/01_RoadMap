import requests
import logging
from typing import List, Dict, Any, Optional

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# --- API 配置 ---
TENCENT_MAP_API_KEY = '5LOBZ-4LXOW-E44RJ-3GSGT-6IABK-5ZBUB' # 真实 Key
SUGGESTION_URL = 'https://apis.map.qq.com/ws/place/v1/suggestion'
DISTANCE_MATRIX_URL = 'https://apis.map.qq.com/ws/distance/v1/matrix'

# 内存缓存，用于存储已解析的地址坐标，避免重复请求
location_cache: Dict[str, str] = {}

def get_location_from_suggestion(keyword: str) -> Optional[str]:
    """
    使用腾讯地图“关键词输入提示”API，将模糊的关键词转换为最匹配地点的经纬度坐标。
    """
    if keyword in location_cache:
        return location_cache[keyword]

    params = {
        'keyword': keyword,
        'region': '北京',  # 限定在北京市内搜索，提高准确性
        'key': TENCENT_MAP_API_KEY
    }
    try:
        response = requests.get(SUGGESTION_URL, params=params, timeout=5.0)
        response.raise_for_status()
        data = response.json()
        logging.info(f"Suggestion API response for '{keyword}': {data}")

        if data['status'] == 0 and data.get('data'):
            # 成功且有推荐结果，选取第一个
            first_suggestion = data['data'][0]
            location = first_suggestion['location']
            coords_str = f"{location['lat']},{location['lng']}"
            location_cache[keyword] = coords_str  # 存入缓存
            return coords_str
        else:
            logging.error(f"Suggestion search failed for '{keyword}'. Status: {data.get('status')}, Message: {data.get('message')}")
            return None
    except Exception as e: # 扩大捕获范围，防止 JSON 解析报错造成崩溃
        logging.error(f"Error during suggestion search for '{keyword}': {e}")
        return None

def calculate_route_durations(points: List[str]) -> List[Dict[str, Any]]:
    """
    接收一个地点名称列表，通过Suggestion API获取坐标，然后计算路程信息。
    """
    if len(points) < 2:
        return []

    # 1. 将所有地址通过 Suggestion API 转换为坐标
    coords_list = [get_location_from_suggestion(p) for p in points]

    # 2. 开始计算路线
    results = []
    for i in range(len(coords_list) - 1):
        start_point_name = points[i]
        end_point_name = points[i+1]
        
        start_coords = coords_list[i]
        end_coords = coords_list[i+1]

        if not start_coords or not end_coords:
            results.append({'from': start_point_name, 'to': end_point_name, 'duration': -1, 'distance': -1})
            continue

        params = {
            'mode': 'driving',
            'from': start_coords,
            'to': end_coords,
            'key': TENCENT_MAP_API_KEY
        }

        try:
            response = requests.get(DISTANCE_MATRIX_URL, params=params, timeout=5.0)
            response.raise_for_status()
            data = response.json()
            logging.info(f"Distance Matrix API response for {start_coords} -> {end_coords}: {data}")

            if data['status'] == 0:
                element = data['result']['rows'][0]['elements'][0]
                if 'duration' in element and 'distance' in element:
                    results.append({
                        'from': start_point_name,
                        'to': end_point_name,
                        'duration': element['duration'],
                        'distance': element['distance']
                    })
                else:
                    logging.warning(f"Route info incomplete for {start_point_name} -> {end_point_name}. API response: {element}")
                    results.append({'from': start_point_name, 'to': end_point_name, 'duration': -1, 'distance': -1})
            else:
                logging.error(f"Distance Matrix API error. Status: {data['status']}, Message: {data['message']}")
                results.append({'from': start_point_name, 'to': end_point_name, 'duration': -1, 'distance': -1})

        except Exception as e: # 🚨 修正：捕获 KeyError, IndexError 及网络异常，确保后端绝对不挂掉
            logging.error(f"Error when processing Distance Matrix API for {start_point_name} -> {end_point_name}: {e}")
            results.append({'from': start_point_name, 'to': end_point_name, 'duration': -1, 'distance': -1})

    return results