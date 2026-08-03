# 智能接待调度控制台 - 系统架构与模块分工 (ARCHITECTURE)

## 1. 架构设计与底层纪律原则

- **微信生态原生禁令**：本项目基于 uni-app (Vue3) 开发并专一发布至微信小程序生态。编写任何代码时，**严禁使用 window、document 等标准网页浏览器原生 DOM/BOM 属性与方法**。网络请求必须调用 `uni.request`，交互提示调用 `uni.showToast`，页面跳转调用 `uni.navigateTo`，所有底层系统能力必须全部调用 `uni.xxx` 标准原生接口。
- **数据解耦与未来升级保护（重要）**：前端所有的 UI 视图页面，绝不允许直接向底层发送本地存储或数据库读写命令，必须全部通过【模块一：状态管家 Store】进行读写代理。第一期项目 Store 底层封装本地存储（`uni.setStorageSync`），确保未来升级为多机协同版本时，仅需替换 Store 底层的数据同步接口，前端各交互 UI 模块做到 **零代码修改、不需要推翻重构**。
- **业务极简与干控原则**：不做复杂多余的自动算路优化与故障自动重推算法；系统仅为人工调度提供数据录入、容量计算、行程推算与一键微信群发输出辅助。避免使用复杂的原生手势拖拽组件，保障政务系统的绝对稳定性。

## 2. 核心数据模型定义（Global Data Models）

### 2.1 任务对象 (Activity)

- `activity_id`：活动唯一标识（字符串）
- `title`：活动名称（字符串）
- `leader`：负责人姓名（字符串）
- `flight_info`：航班信息对象（抵达/离京航站楼、航班号、预计起降时间）
- `fleet`：车队列表（`Array<Vehicle>`）
- `passenger_pool`：乘员总池（`Array<Passenger>`）
- `main_route`：主车队行程路线对象（主车队公共时间轴，包含起点、多个途经点、终点）

### 2.2 车辆对象 (Vehicle)

- `vehicle_id`：车辆唯一标识（字符串）
- `seq_num`：编队序号，如：1号车、2号车（整数）
- `fleet_group`：车辆编组属性（枚举值：`main_fleet` 主车队，`independent` 独立工作车）
- `model_name`：车型名称，如：红旗 H9、别克 GL8（字符串）
- `vip_tag`：礼宾属性标签，如：客人主宾专车、客人随员、业务处室（字符串）
- `max_seats`：实载人数（整数）
- `is_locked`：剩余座位锁定状态（布尔值，`true` 代表已满或锁定，禁止再塞入乘员）
- `driver_name`：司机姓名（字符串）
- `driver_phone`：司机电话（字符串）
- `captain_name`：随车负责人姓名（字符串）
- `assigned_passengers`：本车已绑定的乘员列表（`Array<Passenger>`）
- `independent_route`：独立行程路线对象（仅当该车脱离主车队作为独立工作车时生效，存放该车专属的时间轴数据）

### 2.3 人员对象 (Passenger)

- `passenger_id`：人员唯一标识（字符串）
- `name`：姓名（字符串）
- `title_role`：职务或单位部门（字符串）
- `level_tag`：职级标签（枚举值：1-主宾/省部级，2-随行负责人，3-后勤礼宾，4-机要行李）
- `is_assigned`：是否已分配车辆（布尔值）
- `target_vehicle_id`：关联车辆的唯一标识（字符串或空值）

## 3. 前端模块拆分与分工 (uni-app / Vue3)

### 3.1 模块一：全局状态代理与存储模块 (Store & Mock Layer)

- **对应文件目录**：`/store/activityStore.js`、`/common/mockData.js`
- **职责描述**：
  - **状态管理技术栈约束**：本模块**必须使用 Pinia** 作为全局状态管理库进行开发，禁止使用已过时的 Vuex 或单纯的全局 JS 变量定义。
  - 扮演系统中介，负责维护全局唯一的活动数据结构（Activity）。
  - 处理多轨时间轴的响应式同步（主车队时间轴与单车独立时间轴的读写拆分）。

### 3.2 模块二：航班锚定与立项表单模块 (Flight Form Module)

- **对应文件目录**：`/pages/index/components/FlightForm.vue`
- **职责描述**：渲染活动名称录入表单，对时间逻辑进行校验同步。

### 3.3 模块三：礼宾车队编排与容量控制模块 (Fleet Dispatch Module)

- **对应文件目录**：`/pages/index/components/FleetDispatch.vue`
- **职责描述**：
  - 管理车辆的创建与编组（划分主车队与独立工作车）。
  - 实时监视本车容量与人车绑定关系。

### 3.4 模块四：日程计划与智能排程模块 (Schedule Portal Module)

- **对应文件目录**：`/pages/schedule/schedule.vue` (新增独立 Tab)
- **职责描述**：
  - **双轨调度核心**：提供主车队公共时间轴与工作车独立时间轴的管理入口。
  - **轻量化节点管理**：通过表单与上下移按钮，手动添加、修改、排序节点日程。操作数据通过 Vue3 响应式系统同步推送到 Store，驱动底层模型更新。

### 3.5 模块五：行程输出与协同分享模块 (Schedule Output Module)

- **对应文件目录**：`/pages/summary/summary.vue`
- **职责描述**：
  - **车队行程矩阵**：深度融合时间轴与空间定位，输出包含“人-车-时-地”全景动线的主车队汇总。
  - **单车独立视图分流**：自动识别独立工作车的专属动线，分流生成独立行程工单，避免交叉阅读混乱。
  - 提供 `[一键复制全车排班文字]` 及原生 Canvas 海报生成能力。

### 3.6 模块六：资源档案与基础数据库 (Resource Archive Module - 优先级低)

- **对应文件目录**：`/pages/archive/archive.vue`
- **职责描述**：管理常用车辆参数库与参访地坐标字典库（可视项目进度作为补充模块）。

