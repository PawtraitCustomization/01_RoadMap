# 后端服务说明

本目录包含项目的后端服务，基于 Python 和 FastAPI 构建。

## 1. 功能

- 作为前端的代理，调用腾讯地图 WebService API 进行路线规划计算。
- 提供一个 RESTful API 接口，供前端调用。

## 2. 环境设置与启动

### 2.1. 安装依赖

请确保您已安装 Python 3.8+。然后，在 `backend` 目录下打开终端，运行以下命令安装所需依赖：

```bash
pip install -r requirements.txt
```

### 2.2. 环境变量（可选）

为了安全起见，API 密钥不应硬编码在代码中。在 `services/map_service.py` 文件中，我们已暂时将密钥 `5LOBZ-4LXOW-E44RJ-3GSGT-6IABK-5ZBUB` 作为常量。在生产环境中，建议使用环境变量来管理此密钥。

### 2.3. 启动服务

在 `backend` 目录下，运行以下命令启动 FastAPI 开发服务器：

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- `--reload`: 当代码文件发生变化时，服务器会自动重启。
- `--host 0.0.0.0`: 使服务器可以被局域网内的其他设备（如手机）访问。
- `--port 8000`: 指定服务运行的端口。

服务启动后，您可以在浏览器中访问 `http://127.0.0.1:8000/docs` 查看自动生成的 API 文档 (Swagger UI)。

## 3. 接口说明

### `/api/v1/route/calculate`

- **方法**: `POST`
- **描述**: 接收一个地点列表，计算并返回各路段的车程和距离。
- **请求体 (JSON)**:
  ```json
  {
    "points": ["地点A", "地点B", "地点C"]
  }
  ```
- **成功响应 (JSON)**:
  ```json
  {
    "code": 0,
    "message": "路线计算成功",
    "data": [
      {
        "from": "地点A",
        "to": "地点B",
        "duration": 3500, // 秒
        "distance": 28000 // 米
      },
      {
        "from": "地点B",
        "to": "地点C",
        "duration": 1750,
        "distance": 15200
      }
    ]
  }
  ```

