
// common/mockData.js
// 根据 README.md 第 6 节的内容，声明并导出不可变的常量基础大库

/**
 * 默认车辆基础库
 * @type {Readonly<Array<{model_name: string, max_seats: number, plates: string[]}>>}
 */
const vehicles = [
    { model_name: '红旗 H9', max_seats: 3, plates: ['京A00001', '京A00002'] },
    { model_name: '奔驰 400', max_seats: 3, plates: ['京A00003', '京A00004'] },
    { model_name: '别克 GL8', max_seats: 6, plates: ['京A00005', '京A00006'] },
    { model_name: '威霆', max_seats: 6, plates: ['京A00007', '京A00008'] },
    { model_name: '岚图', max_seats: 5, plates: ['京A00009', '京A00010'] },
    { model_name: '丰田考斯特', max_seats: 15, plates: ['京A00011', '京A00012'] },
    { model_name: '沃尔沃', max_seats: 3, plates: ['京A00013', '京A00014'] },
    { model_name: '奥迪', max_seats: 3, plates: ['京A00015', '京A00016'] },
    { model_name: '行李车', max_seats: 2, plates: ['京A00017', '京A00018'] },
    { model_name: '开道车', max_seats: 3, plates: ['京A00019', '京A00020'] },
    { model_name: '自定义车辆', plates: [''] }
];

/**
 * 默认核心坐标点基础库
 * @type {Readonly<Array<{name: string, type: string}>>}
 */
const landmarks = [
    { name: '首都国际机场 T2 航站楼', type: 'airport' },
    { name: '首都国际机场 T3 航站楼', type: 'airport' },
    { name: '大兴国际机场', type: 'airport' },
    { name: '京西宾馆', type: 'hotel' },
    { name: '故宫西华门', type: 'scenic' },
    { name: '颐和园东宫门', type: 'scenic' },
    { name: '慕田峪长城', type: 'scenic' },
];

/**
 * 默认工作人员基础库
 * @type {Readonly<Array<{name: string, title_role: string, level_tag: number}>>}
 */
const staff = [
    { name: '张三', title_role: '业务处室', level_tag: 3 },
    { name: '李四', title_role: '业务处室', level_tag: 3 },
    { name: '王五', title_role: '礼宾处室', level_tag: 3 },
    { name: '赵六', title_role: '机要', level_tag: 4 },
    { name: '孙七', title_role: '随行负责人', level_tag: 2 },
];

const drivers = [
    { name: '张师傅', phone: '13811112222' },
    { name: '李师傅', phone: '13933334444' },
    { name: '王师傅', phone: '13755556666' },
];

const fleetGroupOptions = [
    { label: '主车队', value: 'main_fleet' },
    { label: '独立工作车', value: 'independent' },
];

const vehicleRemarks = [
    '警车',
    '开道车',
    '主车',
    '外方1车',
    '外方2车',
    '外方3车',
    '业务1车',
    '业务2车',
    '业务3车',
    '礼宾1车',
    '礼宾2车',
    '行李车',
];

// 使用 Object.freeze 确保数据不可变，符合架构要求
export const DEFAULT_VEHICLES = Object.freeze(vehicles);
export const DEFAULT_LANDMARKS = Object.freeze(landmarks);
export const DEFAULT_STAFF = Object.freeze(staff);
export const DEFAULT_DRIVERS = Object.freeze(drivers);
export const FLEET_GROUP_OPTIONS = Object.freeze(fleetGroupOptions);
export const DEFAULT_VEHICLE_REMARKS = Object.freeze(vehicleRemarks);
