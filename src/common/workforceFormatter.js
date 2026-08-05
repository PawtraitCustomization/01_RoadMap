
// src/common/workforceFormatter.js

/**
 * 根据乘客ID在日程的乘客池中查找乘客姓名
 * @param {object} schedule - 当前的日程对象
 * @param {string} passengerId - 乘客ID
 * @returns {string} - 乘客姓名
 */
function getPassengerName(schedule, passengerId) {
    if (!schedule || !schedule.passenger_pool) return '未知';
    const passenger = schedule.passenger_pool.find(p => p.passenger_id === passengerId);
    return passenger ? passenger.name : '未知';
}

function hasValidRoute(route) {
    return Boolean(route && Array.isArray(route.points) && route.points.some(point => point.name));
}

function formatRouteBlock(route) {
    if (!hasValidRoute(route)) {
        return '行程：未规划';
    }

    const validPoints = route.points.filter(point => point.name);
    return validPoints.map((point, index) => {
        const time = point.time || '时间待定';
        if (index === validPoints.length - 1) {
            return `${time} 抵达 ${point.name}`;
        }
        return `${time} 从 ${point.name} 出发`;
    }).join('\n');
}

function getVehicleRoute(vehicle, schedule) {
    if (vehicle?.fleet_group === 'independent' && hasValidRoute(vehicle.independent_route)) {
        return vehicle.independent_route;
    }
    return schedule?.main_route;
}

/**
 * 格式化单台车辆的微信工单文本
 * @param {object} vehicle - 车辆对象
 * @param {object} schedule - 日程对象
 * @returns {string} - 格式化后的单车工单文本
 */
export function formatSingleVehicleWorkforce(vehicle, schedule) {
    const title = `** ${schedule.title} **`;
    const date = new Date(schedule.date).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
    const header = `${title} (${date}) 接待用车安排`;

    let vehicleBlock = `【${vehicle.seq_num}号车 | ${vehicle.model_name}】`;
    if (vehicle.vip_tag) {
        vehicleBlock += ` (${vehicle.vip_tag})`;
    }

    const captainBlock = `随车负责人：${vehicle.captain_name || '未指定'} | ${vehicle.captain_phone || '无'}`;
    const driverBlock = `司机师傅：${vehicle.driver_name || '未指定'} | ${vehicle.driver_phone || '无'}`;

    const passengerNames = vehicle.assigned_passenger_ids.map(id => getPassengerName(schedule, id)).join('、') || '暂无乘客';
    const passengerBlock = `乘员：${passengerNames}`;

    const routeBlock = formatRouteBlock(getVehicleRoute(vehicle, schedule));

    return `${header}\n\n${vehicleBlock}\n${captainBlock}\n${driverBlock}\n${passengerBlock}\n\n${routeBlock}`;
}

/**
 * 格式化所有车辆的微信工单文本
 * @param {object} schedule - 日程对象
 * @returns {string} - 格式化后的全车队工单文本
 */
export function formatAllVehiclesWorkforce(schedule) {
    const title = `** ${schedule.title} **`;
    const date = new Date(schedule.date).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
    const header = `${title} (${date}) 接待用车安排`;
    const separator = `--------------------`;

    const vehicleSections = schedule.fleet.map(vehicle => {
        let vehicleBlock = `【${vehicle.seq_num}号车 | ${vehicle.model_name}】`;
        if (vehicle.vip_tag) {
            vehicleBlock += ` (${vehicle.vip_tag})`;
        }
        
        const captainBlock = `随车负责人：${vehicle.captain_name || '未指定'} | ${vehicle.captain_phone || '无'}`;
        const driverBlock = `司机师傅：${vehicle.driver_name || '未指定'} | ${vehicle.driver_phone || '无'}`;
        
        const passengerNames = vehicle.assigned_passenger_ids.map(id => getPassengerName(schedule, id)).join('、') || '暂无乘客';
        const passengerBlock = `乘员：${passengerNames}`;

        return `${vehicleBlock}\n${captainBlock}\n${driverBlock}\n${passengerBlock}`;
    }).join(`\n${separator}\n`);

    const routeBlock = formatRouteBlock(schedule.main_route);

    return `${header}\n${separator}\n${vehicleSections}\n${separator}\n${routeBlock}`;
}
