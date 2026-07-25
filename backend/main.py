from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from services.map_service import calculate_route_durations

# 创建 FastAPI 应用实例
app = FastAPI(
    title="智能接待调度系统 - 后端API",
    description="为前端提供地图路线计算等服务的轻量级后端。",
    version="1.0.0",
)

# --- 中间件配置 ---
# 配置 CORS 跨域资源共享
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中，应该替换为前端应用的实际域名
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有 HTTP 方法
    allow_headers=["*"],  # 允许所有 HTTP 请求头
)


# --- 数据模型定义 ---
# 定义 /calculate 接口的请求体模型
class RouteCalculationRequest(BaseModel):
    points: List[str]

    class Config:
        schema_extra = {
            "example": {
                "points": ["首都国际机场T3航站楼", "故宫博物院", "北京国家大剧院"]
            }
        }

# --- API 路由定义 ---
@app.post("/api/v1/route/calculate")
def calculate_route(request: RouteCalculationRequest):
    """
    接收前端发送的地点列表，调用地图服务进行计算，并返回结果。
    """
    if not request.points or len(request.points) < 2:
        raise HTTPException(
            status_code=400,
            detail="请求失败：地点列表至少需要包含两个点。"
        )

    try:
        # 调用核心服务逻辑
        durations = calculate_route_durations(request.points)
        
        if not durations:
            # 如果服务层返回空列表（可能因为所有路段都计算失败）
            raise HTTPException(
                status_code=500,
                detail="路线计算失败：无法从地图服务获取有效的路线信息。"
            )
            
        return {
            "code": 0,
            "message": "路线计算成功",
            "data": durations
        }
    except Exception as e:
        # 捕获其他潜在异常
        print(f"错误: 在 /api/v1/route/calculate 接口中发生未知错误: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"服务器内部错误: {e}"
        )

# --- 应用根路由（可选） ---
@app.get("/")
def read_root():
    return {"message": "欢迎使用智能接待调度系统后端API"}
