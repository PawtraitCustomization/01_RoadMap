// store/activityStore.js
import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { getVehicleRemark } from '../common/vehicleFormatter.js';

// --- 辅助函数 ---
const generateUniqueId = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 9)}`;
const getTodayDate = () => new Date().toISOString().split('T')[0];
const createDefaultRoute = () => ({
    points: [{ name: '出发地', time: '' }, { name: '目的地', time: '' }],
});

const createNewSchedule = (date) => ({
    date: date,
    activity_id: `act_${generateUniqueId()}`,
    title: '名称（同名活动可复制数据）',
    flight_info: { arrival_flight: '', arrival_time: '' },
    fleet: [],
    passenger_pool: [],
    main_route: createDefaultRoute(),
});

const normalizeRoute = (route) => {
    if (!route || !Array.isArray(route.points) || route.points.length === 0) {
        return createDefaultRoute();
    }

    return {
        ...route,
        points: route.points.map(point => ({
            ...point,
            name: point?.name || '',
            time: point?.time || '',
        })),
    };
};

const normalizeRoutePoint = (point = {}) => ({
    name: point.name || '',
    time: point.time || '',
});

const normalizeVehicle = (vehicle = {}) => {
    const normalizedVehicle = { ...vehicle };
    delete normalizedVehicle.captain_name;
    delete normalizedVehicle.captain_phone;
    delete normalizedVehicle.seq_num;

    const fleetGroup = ['main_fleet', 'independent'].includes(vehicle.fleet_group)
        ? vehicle.fleet_group
        : 'main_fleet';

    return {
        ...normalizedVehicle,
        vehicle_remark: getVehicleRemark(vehicle),
        fleet_group: fleetGroup,
        independent_route: normalizeRoute(vehicle.independent_route),
        assigned_passenger_ids: Array.isArray(vehicle.assigned_passenger_ids) ? vehicle.assigned_passenger_ids : [],
    };
};

const normalizeSchedule = (schedule = {}) => {
    const { route, ...scheduleWithoutLegacyRoute } = schedule;
    const sourceFleet = Array.isArray(scheduleWithoutLegacyRoute.fleet)
        ? [...scheduleWithoutLegacyRoute.fleet]
        : [];

    // 旧数据曾用 seq_num 控制显示顺序；迁移时保留用户原来的视觉顺序。
    if (sourceFleet.length > 0 && sourceFleet.every(vehicle => vehicle.seq_num !== undefined)) {
        sourceFleet.sort((a, b) => Number(a.seq_num || 0) - Number(b.seq_num || 0));
    }

    return {
        ...scheduleWithoutLegacyRoute,
        fleet: sourceFleet.map(normalizeVehicle),
        passenger_pool: Array.isArray(scheduleWithoutLegacyRoute.passenger_pool)
            ? scheduleWithoutLegacyRoute.passenger_pool
            : [],
        main_route: normalizeRoute(scheduleWithoutLegacyRoute.main_route || route),
    };
};

// --- 常量 ---
const STORAGE_KEY = 'roadmap_activity_data'; // 使用新的KEY以避免旧的损坏数据

// --- Store 定义 ---
export const useActivityStore = defineStore('activity', () => {

    // --- 状态加载器 (核心重写部分) ---
    const loadState = () => {
        let state = null;
        try {
            const jsonData = uni.getStorageSync(STORAGE_KEY);
            if (jsonData) {
                const parsed = JSON.parse(jsonData);
                if (parsed && Array.isArray(parsed.schedules) && parsed.schedules.every(s => s.fleet && s.passenger_pool)) {
                    state = {
                        ...parsed,
                        schedules: parsed.schedules.map(normalizeSchedule),
                    }; // 数据校验通过并完成结构迁移
                }
            }
        } catch (e) {
            console.error("加载状态失败，旧数据可能已损坏，将清除。", e);
            uni.removeStorageSync(STORAGE_KEY);
        }

        if (!state || state.schedules.length === 0) {
            return {
                schedules: [createNewSchedule(getTodayDate())],
                currentDayIndex: 0,
            };
        }
        return state;
    };

    // --- 状态 (State) ---
    const state = ref(loadState());

    // --- 持久化 ---
    watch(state, (newState) => {
        uni.setStorageSync(STORAGE_KEY, JSON.stringify(newState));
    }, { deep: true });

    // --- 计算属性 (Getters) ---
    const currentDaySchedule = computed(() => state.value.schedules[state.value.currentDayIndex] || null);
    const currentDayIndex = computed(() => state.value.currentDayIndex);
    const currentDayNumber = computed(() => state.value.currentDayIndex + 1);

    // --- 操作 (Actions) ---

    // 辅助函数：按日期排序
    const sortSchedules = () => {
        state.value.schedules.sort((a, b) => new Date(a.date) - new Date(b.date));
    };

    const findOrCreateScheduleByDate = (date) => {
        sortSchedules();
        const existingIndex = state.value.schedules.findIndex(s => s.date === date);
        if (existingIndex !== -1) {
            state.value.currentDayIndex = existingIndex;
        } else {
            const newSchedule = createNewSchedule(date);
            state.value.schedules.push(newSchedule);
            sortSchedules(); // 重新排序以确定新日程的正确位置
            state.value.currentDayIndex = state.value.schedules.findIndex(s => s.date === date);
        }
    };
    
    const goToNextDay = () => {
        if (state.value.currentDayIndex < state.value.schedules.length - 1) {
            state.value.currentDayIndex++;
        } else {
            // 如果已经是最后一天，则创建新的一天
            const lastDate = new Date(state.value.schedules[state.value.schedules.length - 1].date);
            lastDate.setDate(lastDate.getDate() + 1);
            const newDate = lastDate.toISOString().split('T')[0];
            findOrCreateScheduleByDate(newDate);
        }
    };

    const goToPrevDay = () => {
        if (state.value.currentDayIndex > 0) {
            state.value.currentDayIndex--;
        }
    };

    
    // 辅助函数：安全地获取当前日程
    const getCurrentSchedule = () => {
        const schedule = currentDaySchedule.value;
        if (!schedule) {
            console.error("在执行操作时未能找到当前日程");
            return null;
        }
        return schedule;
    }

    const addVehicle = (vehicleData) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;

        const newVehicle = {
            vehicle_id: `vh_${generateUniqueId()}`,
            vehicle_remark: `${(schedule.fleet.length || 0) + 1}号车`,
            model_name: vehicleData.model_name,
            max_seats: vehicleData.max_seats,
            is_locked: false, // <-- 补上这个缺失的属性
            fleet_group: 'main_fleet',
            license_plate: '',
            driver_name: '',
            driver_phone: '',
            vip_tag: '',
            assigned_passenger_ids: [],
            independent_route: createDefaultRoute(),
        };
        // 不可变更新：创建新数组
        schedule.fleet = [...schedule.fleet, newVehicle];
    };
    
    const updateVehicle = (updatedData) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;
        
        schedule.fleet = schedule.fleet.map(v => 
            v.vehicle_id === updatedData.vehicle_id ? normalizeVehicle({ ...v, ...updatedData }) : v
        );
    };

    const deleteVehicle = (vehicleId) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;
        
        // 解绑乘客
        const vehicle = schedule.fleet.find(v => v.vehicle_id === vehicleId);
        if (vehicle && vehicle.assigned_passenger_ids.length > 0) {
            schedule.passenger_pool = schedule.passenger_pool.map(p => {
                if (vehicle.assigned_passenger_ids.includes(p.passenger_id)) {
                    return { ...p, is_assigned: false, target_vehicle_id: null };
                }
                return p;
            });
        }
        
        // 过滤车辆
        schedule.fleet = schedule.fleet.filter(v => v.vehicle_id !== vehicleId);
    };

    const moveVehicle = (vehicleId, direction) => {
        const schedule = getCurrentSchedule();
        if (!schedule || !Array.isArray(schedule.fleet)) return;

        const fromIndex = schedule.fleet.findIndex(vehicle => vehicle.vehicle_id === vehicleId);
        const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
        if (fromIndex < 0 || toIndex < 0 || toIndex >= schedule.fleet.length) return;

        const reorderedFleet = [...schedule.fleet];
        [reorderedFleet[fromIndex], reorderedFleet[toIndex]] = [reorderedFleet[toIndex], reorderedFleet[fromIndex]];
        schedule.fleet = reorderedFleet;
    };

    const assignPassengerToVehicle = (passengerId, vehicleId) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;

        const vehicle = schedule.fleet.find(v => v.vehicle_id === vehicleId);
        if (!vehicle) return;

        // 检查座位
        const remainingSeats = vehicle.max_seats - vehicle.assigned_passenger_ids.length;
        if (remainingSeats <= 0) {
             uni.showToast({ title: '座位不足', icon: 'none' });
             return;
        }

        // 不可变方式更新乘客和车辆
        schedule.passenger_pool = schedule.passenger_pool.map(p => {
             if (p.passenger_id === passengerId) {
                // 如果乘客已在其他车上，先从旧车上解绑 (此部分逻辑较复杂，暂时简化)
                return { ...p, is_assigned: true, target_vehicle_id: vehicleId };
             }
             return p;
        });
        
        schedule.fleet = schedule.fleet.map(v => {
            if (v.vehicle_id === vehicleId) {
                return { ...v, assigned_passenger_ids: [...v.assigned_passenger_ids, passengerId] };
            }
            // 如果乘客之前在其他车，也应在这里处理解绑
            return v;
        });
    };

    const unassignPassenger = (passengerId) => {
         const schedule = getCurrentSchedule();
        if (!schedule) return;

        const passenger = schedule.passenger_pool.find(p => p.passenger_id === passengerId);
        if (!passenger || !passenger.is_assigned) return;

        const vehicleId = passenger.target_vehicle_id;

        // 更新乘客
        schedule.passenger_pool = schedule.passenger_pool.map(p => 
            p.passenger_id === passengerId ? { ...p, is_assigned: false, target_vehicle_id: null } : p
        );

        // 更新车辆
        schedule.fleet = schedule.fleet.map(v => {
            if (v.vehicle_id === vehicleId) {
                return { ...v, assigned_passenger_ids: v.assigned_passenger_ids.filter(id => id !== passengerId) };
            }
            return v;
        });
    };

    const addPassenger = (passengerData) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;

        const newPassenger = {
            passenger_id: `ps_${generateUniqueId()}`,
            name: passengerData.name,
            title_role: passengerData.title_role,
            level_tag: passengerData.level_tag || 3, // Default level
            is_assigned: false,
            target_vehicle_id: null,
        };
        
        if (!Array.isArray(schedule.passenger_pool)) {
            schedule.passenger_pool = [];
        }

        schedule.passenger_pool = [...schedule.passenger_pool, newPassenger];
    };

    const deletePassenger = (passengerId) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return;

        // 先将乘客从车辆中解绑
        unassignPassenger(passengerId);

        // 然后从人员池中移除
        schedule.passenger_pool = schedule.passenger_pool.filter(p => p.passenger_id !== passengerId);
    };

    const findAndCopyConfigs = (sourceSchedule) => {
        const schedule = getCurrentSchedule();
        if (!schedule || !sourceSchedule) return;

        const passengerIdMap = new Map();
        const vehicleIdMap = new Map();

        const copiedPassengers = (sourceSchedule.passenger_pool || []).map(passenger => {
            const newPassengerId = `ps_${generateUniqueId()}`;
            passengerIdMap.set(passenger.passenger_id, newPassengerId);

            return {
                ...passenger,
                passenger_id: newPassengerId,
            };
        });

        const copiedFleet = (sourceSchedule.fleet || []).map(vehicle => {
            const newVehicleId = `vh_${generateUniqueId()}`;
            vehicleIdMap.set(vehicle.vehicle_id, newVehicleId);

            return {
                ...vehicle,
                vehicle_id: newVehicleId,
                fleet_group: vehicle.fleet_group || 'main_fleet',
                independent_route: createDefaultRoute(),
                assigned_passenger_ids: (vehicle.assigned_passenger_ids || [])
                    .map(passengerId => passengerIdMap.get(passengerId))
                    .filter(Boolean),
            };
        });

        schedule.fleet = copiedFleet;
        schedule.passenger_pool = copiedPassengers.map(passenger => ({
            ...passenger,
            target_vehicle_id: passenger.target_vehicle_id ? vehicleIdMap.get(passenger.target_vehicle_id) || null : null,
        }));
    };

    const getRouteByTarget = (target = {}) => {
        const schedule = getCurrentSchedule();
        if (!schedule) return null;

        if (target.type === 'vehicle') {
            const vehicle = schedule.fleet.find(v => v.vehicle_id === target.vehicleId);
            if (!vehicle) return null;
            if (!vehicle.independent_route) {
                vehicle.independent_route = createDefaultRoute();
            }
            return vehicle.independent_route;
        }

        if (!schedule.main_route) {
            schedule.main_route = createDefaultRoute();
        }
        return schedule.main_route;
    };

    const addRouteNode = (target, pointData) => {
        const route = getRouteByTarget(target);
        if (!route) return;
        if (!Array.isArray(route.points)) {
            route.points = [];
        }
        route.points.push(normalizeRoutePoint(pointData));
    };

    const updateRouteNode = (target, index, pointData) => {
        const route = getRouteByTarget(target);
        if (!route || !Array.isArray(route.points) || !route.points[index]) return;
        route.points[index] = normalizeRoutePoint(pointData);
    };

    const deleteRouteNode = (target, index) => {
        const route = getRouteByTarget(target);
        if (!route || !Array.isArray(route.points) || !route.points[index]) return;
        route.points.splice(index, 1);
    };

    const moveRouteNode = (target, fromIndex, direction) => {
        const route = getRouteByTarget(target);
        if (!route || !Array.isArray(route.points)) return;
        const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
        if (fromIndex < 0 || toIndex < 0 || fromIndex >= route.points.length || toIndex >= route.points.length) return;
        [route.points[fromIndex], route.points[toIndex]] = [route.points[toIndex], route.points[fromIndex]];
    };

    const resetAllData = () => {
        uni.clearStorageSync();
        state.value = {
            schedules: [createNewSchedule(getTodayDate())],
            currentDayIndex: 0,
        };
    };

    // --- 暴露 API ---
    return {
        state,
        currentDaySchedule,
        currentDayIndex,
        currentDayNumber, // 暴露天数
        goToNextDay,      // 暴露"后一天"
        goToPrevDay,      // 暴露"前一天"
        findOrCreateScheduleByDate, // 暴露日期选择逻辑
        addVehicle,
        updateVehicle,
        deleteVehicle,
        moveVehicle,
        assignPassengerToVehicle,
        unassignPassenger,
        addPassenger,
        deletePassenger,
        findAndCopyConfigs,
        addRouteNode,
        updateRouteNode,
        deleteRouteNode,
        moveRouteNode,
        resetAllData
    };
});
