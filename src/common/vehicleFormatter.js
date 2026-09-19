// 统一车辆备注的显示与旧数据兼容逻辑。
export function getVehicleRemark(vehicle = {}, fallback = '车辆') {
    const remark = String(vehicle.vehicle_remark ?? '').trim();
    if (remark) return remark;

    const legacySeqNum = vehicle.seq_num;
    if (legacySeqNum !== undefined && legacySeqNum !== null && String(legacySeqNum).trim()) {
        return `${String(legacySeqNum).trim()}号车`;
    }

    return fallback;
}
