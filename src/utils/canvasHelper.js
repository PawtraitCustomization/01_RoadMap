// src/utils/canvasHelper.js

export const POSTER_CONFIG = Object.freeze({
    width: 750,
    paddingX: 36,
    headerHeight: 80,
    subHeaderHeight: 58,
    footerHeight: 44,
    timelineGap: 18,
    vehicleCardGap: 18,
    vehicleCardPadding: 18,
    vehicleCardRadius: 10,
    vehicleNumberColumnWidth: 112,
    vehicleMetaColumnWidth: 160,
    vehicleColumnGap: 16,
    vehicleDividerWidth: 2,
    maxCanvasHeight: 4000,
    primaryColor: '#C8102E',
    textColor: '#333333',
    mutedColor: '#999999',
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
});

const DEFAULT_FONT_SIZE = 24;
const CJK_CHAR_WIDTH_RATIO = 1;
const ASCII_CHAR_WIDTH_RATIO = 0.58;

export function getDevicePixelRatio() {
    const systemInfo = uni.getSystemInfoSync();
    return systemInfo.pixelRatio || 1;
}

export function setupCanvasDpr(canvas, ctx, logicalWidth, logicalHeight) {
    const dpr = getDevicePixelRatio();
    canvas.width = logicalWidth * dpr;
    canvas.height = logicalHeight * dpr;
    ctx.scale(dpr, dpr);
    return dpr;
}

export function fillWhiteBackground(ctx, width, height) {
    ctx.fillStyle = POSTER_CONFIG.backgroundColor;
    ctx.fillRect(0, 0, width, height);
}

export function drawRoundRect(ctx, x, y, width, height, radius, options = {}) {
    const safeRadius = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + safeRadius, y);
    ctx.lineTo(x + width - safeRadius, y);
    ctx.arcTo(x + width, y, x + width, y + safeRadius, safeRadius);
    ctx.lineTo(x + width, y + height - safeRadius);
    ctx.arcTo(x + width, y + height, x + width - safeRadius, y + height, safeRadius);
    ctx.lineTo(x + safeRadius, y + height);
    ctx.arcTo(x, y + height, x, y + height - safeRadius, safeRadius);
    ctx.lineTo(x, y + safeRadius);
    ctx.arcTo(x, y, x + safeRadius, y, safeRadius);
    ctx.closePath();

    if (options.fillStyle) {
        ctx.fillStyle = options.fillStyle;
        ctx.fill();
    }

    if (options.strokeStyle) {
        ctx.strokeStyle = options.strokeStyle;
        ctx.lineWidth = options.lineWidth || 1;
        ctx.stroke();
    }
}

export function estimateTextWidth(text = '', fontSize = DEFAULT_FONT_SIZE) {
    return String(text).split('').reduce((total, char) => {
        const ratio = /[\u0000-\u00ff]/.test(char) ? ASCII_CHAR_WIDTH_RATIO : CJK_CHAR_WIDTH_RATIO;
        return total + fontSize * ratio;
    }, 0);
}

export function estimateWrappedLineCount(text = '', maxWidth, fontSize = DEFAULT_FONT_SIZE, maxLines = 2) {
    const content = String(text || '');
    if (!content) return 1;

    let lineCount = 1;
    let currentWidth = 0;

    for (const char of content) {
        const charWidth = estimateTextWidth(char, fontSize);
        if (currentWidth + charWidth > maxWidth) {
            lineCount += 1;
            currentWidth = charWidth;
            if (lineCount >= maxLines) return maxLines;
        } else {
            currentWidth += charWidth;
        }
    }

    return Math.min(lineCount, maxLines);
}

export function splitTextToLines(ctx, text = '', maxWidth, maxLines = 2) {
    const content = String(text || '');
    const lines = [];
    let currentLine = '';

    for (const char of content) {
        const testLine = `${currentLine}${char}`;
        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = char;
            if (lines.length === maxLines) break;
        } else {
            currentLine = testLine;
        }
    }

    if (lines.length < maxLines && currentLine) {
        lines.push(currentLine);
    }

    if (lines.length > maxLines) {
        lines.length = maxLines;
    }

    const joined = lines.join('');
    if (joined.length < content.length && lines.length > 0) {
        lines[lines.length - 1] = addEllipsis(ctx, lines[lines.length - 1], maxWidth);
    }

    return lines.length > 0 ? lines : [''];
}

export function addEllipsis(ctx, text, maxWidth) {
    const ellipsis = '...';
    let result = String(text || '');
    while (result && ctx.measureText(`${result}${ellipsis}`).width > maxWidth) {
        result = result.slice(0, -1);
    }
    return `${result}${ellipsis}`;
}

export function drawTextWithWrap(ctx, text, x, y, maxWidth, options = {}) {
    const lineHeight = options.lineHeight || 28;
    const maxLines = options.maxLines || 2;
    const lines = splitTextToLines(ctx, text, maxWidth, maxLines);

    lines.forEach((line, index) => {
        ctx.fillText(line, x, y + index * lineHeight);
    });

    return {
        lines,
        height: lines.length * lineHeight,
        nextY: y + lines.length * lineHeight,
    };
}

export function formatPosterRoutePoint(point = {}) {
    const time = point.time || '时间待定';
    const name = point.name || '地点待定';
    return { time, name };
}

export function getPassengerNames(vehicle = {}, schedule = {}) {
    const passengerPool = Array.isArray(schedule.passenger_pool) ? schedule.passenger_pool : [];
    const passengerIds = Array.isArray(vehicle.assigned_passenger_ids) ? vehicle.assigned_passenger_ids : [];
    const names = passengerIds.map((passengerId) => {
        const passenger = passengerPool.find(item => item.passenger_id === passengerId);
        return passenger ? passenger.name : '未知';
    });
    return names.length > 0 ? names.join('，') : '暂无乘员';
}

export function calculateTimelineHeight(route = {}, options = {}) {
    const points = Array.isArray(route.points) ? route.points : [];
    if (points.length === 0) return 0;

    const maxTextWidth = options.maxTextWidth || 520;
    const fontSize = options.fontSize || 24;
    const lineHeight = options.lineHeight || 30;
    const nodeGap = options.nodeGap || 18;

    return points.reduce((total, point) => {
        const { name } = formatPosterRoutePoint(point);
        const lines = estimateWrappedLineCount(name, maxTextWidth, fontSize, 2);
        return total + Math.max(42, lines * lineHeight) + nodeGap;
    }, 0);
}

export function calculateVehicleCardHeight(vehicle = {}, schedule = {}, options = {}) {
    const maxTextWidth = options.maxTextWidth || 320;
    const fontSize = options.fontSize || 28;
    const lineHeight = options.lineHeight || 36;
    const verticalPadding = options.verticalPadding || 22;
    const contentGap = options.contentGap || 10;
    const minHeight = options.minHeight || 132;
    const passengerNames = getPassengerNames(vehicle, schedule);
    const passengerLines = estimateWrappedLineCount(`乘员：${passengerNames}`, maxTextWidth, fontSize, 3);
    const contentHeight = lineHeight + contentGap + passengerLines * lineHeight;
    return Math.max(minHeight, verticalPadding * 2 + contentHeight);
}

export function calculatePosterHeight(schedule = {}, options = {}) {
    const config = { ...POSTER_CONFIG, ...options };
    const fleet = Array.isArray(schedule.fleet) ? schedule.fleet : [];
    const timelineHeight = calculateTimelineHeight(schedule.main_route, {
        maxTextWidth: config.width - config.paddingX * 2 - 90,
    });
    const vehicleCardsHeight = fleet.reduce((total, vehicle) => {
        const cardWidth = config.width - config.paddingX * 2;
        const innerWidth = cardWidth - config.vehicleCardPadding * 2;
        const middleTextWidth = innerWidth
            - config.vehicleNumberColumnWidth
            - config.vehicleMetaColumnWidth
            - config.vehicleColumnGap * 3
            - config.vehicleDividerWidth;
        return total + calculateVehicleCardHeight(vehicle, schedule, {
            maxTextWidth: middleTextWidth,
        }) + config.vehicleCardGap;
    }, 0);

    const totalHeight = config.headerHeight
        + config.subHeaderHeight
        + 30
        + timelineHeight
        + 30
        + vehicleCardsHeight
        + config.footerHeight;

    return Math.ceil(totalHeight);
}

export function warnIfCanvasTooTall(height, limit = POSTER_CONFIG.maxCanvasHeight) {
    if (height <= limit) return false;
    console.warn(`[Canvas Poster] 预计算高度 ${height}px 超过 ${limit}px，车辆过多时图片可能被压缩。`);
    uni.showToast({
        title: '车辆过多，图片可能被压缩',
        icon: 'none',
        duration: 2000,
    });
    return true;
}

export function saveImageWithAlbumAuth(tempFilePath) {
    return new Promise((resolve, reject) => {
        const saveImage = () => {
            uni.saveImageToPhotosAlbum({
                filePath: tempFilePath,
                success: resolve,
                fail: reject,
            });
        };

        uni.authorize({
            scope: 'scope.writePhotosAlbum',
            success: saveImage,
            fail: () => {
                uni.showModal({
                    title: '需要相册权限',
                    content: '请开启保存到相册权限，以便导出排班长图。',
                    confirmText: '去设置',
                    success: (res) => {
                        if (!res.confirm) {
                            reject(new Error('用户取消相册授权'));
                            return;
                        }
                        uni.openSetting({
                            success: (settingRes) => {
                                if (settingRes.authSetting['scope.writePhotosAlbum']) {
                                    saveImage();
                                } else {
                                    reject(new Error('用户未开启相册权限'));
                                }
                            },
                            fail: reject,
                        });
                    },
                });
            },
        });
    });
}
