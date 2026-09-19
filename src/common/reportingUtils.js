import { getVehicleRemark } from './vehicleFormatter.js';

export const WORK_MEAL_FIELDS = Object.freeze([
    { key: 'business_staff', label: '业务处工作人数' },
    { key: 'protocol_staff', label: '礼宾处工作人数' },
    { key: 'other_units', label: '其他单位司机和工作人数' },
    { key: 'honor_guard', label: '仪仗队人数' },
    { key: 'technical_staff', label: '技术人数' },
    { key: 'media_medical_interpreter', label: '摄影、医生、翻译人数' },
    { key: 'service_staff', label: '勤务人数' },
]);

export function normalizeLicensePlate(value = '') {
    return String(value || '').replace(/\s+/g, '').toUpperCase();
}

export function normalizeNonNegativeInteger(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

export function createEmptyMealCounts(source = {}) {
    return WORK_MEAL_FIELDS.reduce((counts, field) => {
        counts[field.key] = normalizeNonNegativeInteger(source[field.key]);
        return counts;
    }, {});
}

export function getReportingEventVehicles(schedule = {}, supportVehiclePool = [], event = {}) {
    const fleetIds = new Set(Array.isArray(event.selected_fleet_vehicle_ids) ? event.selected_fleet_vehicle_ids : []);
    const supportIds = new Set(Array.isArray(event.selected_support_vehicle_ids) ? event.selected_support_vehicle_ids : []);

    const fleetVehicles = (schedule.fleet || [])
        .filter(vehicle => fleetIds.has(vehicle.vehicle_id))
        .map(vehicle => ({
            source: 'fleet',
            id: vehicle.vehicle_id,
            vehicle_remark: getVehicleRemark(vehicle),
            license_plate: normalizeLicensePlate(vehicle.license_plate),
        }));

    const supportVehicles = (supportVehiclePool || [])
        .filter(vehicle => supportIds.has(vehicle.support_vehicle_id))
        .map(vehicle => ({
            source: 'support',
            id: vehicle.support_vehicle_id,
            vehicle_remark: String(vehicle.vehicle_remark || '').trim() || '车辆',
            license_plate: normalizeLicensePlate(vehicle.license_plate),
        }));

    return [...fleetVehicles, ...supportVehicles];
}

export function findDuplicatePlate(vehicles = []) {
    const seen = new Set();
    for (const vehicle of vehicles) {
        const plate = normalizeLicensePlate(vehicle.license_plate);
        if (!plate) continue;
        if (seen.has(plate)) return plate;
        seen.add(plate);
    }
    return '';
}

export function getEffectiveDriverCount(event = {}, vehicleCount = 0) {
    if (event.driver_count_mode === 'manual') {
        return normalizeNonNegativeInteger(event.manual_driver_count);
    }
    return normalizeNonNegativeInteger(vehicleCount);
}

export function getWorkMealTotal(event = {}, vehicleCount = 0) {
    const mealCounts = createEmptyMealCounts(event.meal_counts);
    return getEffectiveDriverCount(event, vehicleCount)
        + WORK_MEAL_FIELDS.reduce((total, field) => total + mealCounts[field.key], 0);
}

export function formatVehicleReport(event = {}, vehicles = []) {
    const name = String(event.name || '').trim() || '未命名场次';
    const plateText = vehicles.map(vehicle => {
        return vehicle.license_plate || `车牌待补（${vehicle.vehicle_remark || '车辆'}）`;
    }).join('，');

    return [
        `【${name}】`,
        `共有${vehicles.length}辆车，车牌号是：${plateText || '暂无'}`,
    ].join('\n');
}

export function formatWorkMealReport(event = {}, vehicleCount = 0) {
    const name = String(event.name || '').trim() || '未命名场次';
    const mealCounts = createEmptyMealCounts(event.meal_counts);
    const driverCount = getEffectiveDriverCount(event, vehicleCount);
    const detailLines = [];

    if (driverCount > 0) {
        detailLines.push(`司机人数：${driverCount}人`);
    }

    WORK_MEAL_FIELDS.forEach((field) => {
        const count = mealCounts[field.key];
        if (count > 0) {
            detailLines.push(`${field.label}：${count}人`);
        }
    });

    return [
        `【${name}】工作餐统计`,
        ...detailLines,
        `工作餐总人数：${getWorkMealTotal(event, vehicleCount)}人`,
    ].join('\n');
}
