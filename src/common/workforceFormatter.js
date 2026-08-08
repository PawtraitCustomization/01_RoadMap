// src/common/workforceFormatter.js

function getPassengerName(schedule, passengerId) {
    if (!schedule || !Array.isArray(schedule.passenger_pool)) return '未知';
    const passenger = schedule.passenger_pool.find(item => item.passenger_id === passengerId);
    return passenger ? passenger.name : '未知';
}

function formatDate(schedule) {
    return schedule?.date || '日期待定';
}

function getPassengerNames(vehicle, schedule) {
    const passengerIds = Array.isArray(vehicle?.assigned_passenger_ids) ? vehicle.assigned_passenger_ids : [];
    const names = passengerIds.map(passengerId => getPassengerName(schedule, passengerId)).filter(Boolean);
    return names.length > 0 ? names.join('，') : '暂无乘员';
}

function formatRouteLine(route) {
    const points = Array.isArray(route?.points) ? route.points.filter(point => point?.name || point?.time) : [];
    if (points.length === 0) {
        return '未规划';
    }

    return points.map(point => {
        const time = point.time || '时间待定';
        const name = point.name || '地点待定';
        return `[${time}] ${name}`;
    }).join(' -> ');
}

function formatVehicleTitle(vehicle) {
    const tag = vehicle?.vip_tag || '未标注';
    const model = vehicle?.model_name || '车型待定';
    return `${vehicle?.seq_num || '-'}号车 [${tag}] (${model})`;
}

function formatVehicleContact(vehicle) {
    const captainName = vehicle?.captain_name || '未指定';
    const captainPhone = vehicle?.captain_phone || '无';
    const driverName = vehicle?.driver_name || '未指定';
    const driverPhone = vehicle?.driver_phone || '无';
    return `负责人：${captainName} ${captainPhone} | 司机：${driverName} ${driverPhone}`;
}

function sortBySeqNum(fleet) {
    return [...(fleet || [])].sort((a, b) => Number(a.seq_num || 0) - Number(b.seq_num || 0));
}

export function formatMainFleetWorkforce(schedule) {
    const mainFleet = sortBySeqNum(schedule?.fleet || [])
        .filter(vehicle => (vehicle.fleet_group || 'main_fleet') === 'main_fleet');
    const title = schedule?.title || '未命名活动';
    const routeLine = formatRouteLine(schedule?.main_route);
    const vehicleBlocks = mainFleet.map(vehicle => {
        return [
            formatVehicleTitle(vehicle),
            formatVehicleContact(vehicle),
            `乘员：${getPassengerNames(vehicle, schedule)}`,
        ].join('\n');
    });

    const header = [`【${title}】行程排班通知`, `日期：${formatDate(schedule)}`].join('\n');
    const routeSection = ['【主车队动线】', routeLine].join('\n');

    return [header, routeSection, ...vehicleBlocks].join('\n\n').trim();
}

export function formatIndependentVehicleWorkforce(vehicle, schedule) {
    const title = schedule?.title || '未命名活动';
    const routeLine = formatRouteLine(vehicle?.independent_route);

    return [
        `【${title}】单车专属行程通知`,
        `日期：${formatDate(schedule)}`,
        '',
        formatVehicleTitle(vehicle),
        '【本车专属动线】',
        routeLine,
        '',
        formatVehicleContact(vehicle),
        `乘员：${getPassengerNames(vehicle, schedule)}`,
    ].join('\n').trim();
}

// 兼容旧导入命名：现在只输出主车队排班表。
export function formatAllVehiclesWorkforce(schedule) {
    return formatMainFleetWorkforce(schedule);
}

// 兼容旧导入命名：独立车输出专属工单，主车队车辆也可输出单车摘要。
export function formatSingleVehicleWorkforce(vehicle, schedule) {
    return formatIndependentVehicleWorkforce(vehicle, schedule);
}
