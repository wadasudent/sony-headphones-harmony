import { codecName, eqPresetName, HeadphoneSnapshot, NoiseMode } from './MdrCore';

const UNREAD = '未读取';

// Accept model identifiers and numeric firmware versions only. A device can put
// arbitrary text in either MDR string field, even after a successful handshake.
function reportModel(value: string): string {
  const model = value.trim().toUpperCase().replace(/^SONY +/, '');
  if (/^(WH|WF|WI|MDR)-[A-Z]{0,4}[0-9]{1,4}[A-Z0-9]{0,5}$/.test(model) ||
    /^(LINKBUDS( S| OPEN| FIT)?|ULT WEAR)$/.test(model)) { return model; }
  return value.length === 0 ? UNREAD : '格式未识别，已省略';
}

function reportFirmware(value: string): string {
  if (/^[0-9]{1,3}(\.[0-9]{1,3}){1,2}$/.test(value)) { return value; }
  return value.length === 0 ? UNREAD : '格式未识别，已省略';
}

function hexByte(value: number): string {
  return '0x' + value.toString(16).toUpperCase().padStart(2, '0');
}

function batteryReading(level: number, charging: boolean): string {
  if (level < 0) { return UNREAD; }
  return level + '%' + (charging ? '（充电中）' : '');
}

function noiseReading(snapshot: HeadphoneSnapshot): string {
  switch (snapshot.noiseMode) {
    case NoiseMode.Off: return '关闭';
    case NoiseMode.Cancel: return '降噪';
    case NoiseMode.Ambient: return '环境声（' + snapshot.ambientLevel + '）';
    default: return UNREAD;
  }
}

export function buildCompatibilityReport(snapshot: HeadphoneSnapshot): string {
  const functions = snapshot.functions;
  const hasPair = functions.indexOf(0x21) >= 0 || functions.indexOf(0x29) >= 0;
  const hasCase = functions.indexOf(0x22) >= 0 || functions.indexOf(0x2a) >= 0;
  const features: string[] = [];
  if (functions.indexOf(0x20) >= 0 || functions.indexOf(0x28) >= 0) { features.push('整机电量'); }
  if (hasPair) { features.push('分耳电量'); }
  if (hasCase) { features.push('充电盒电量'); }
  if (functions.indexOf(0x12) >= 0) { features.push('音频编码'); }
  if (snapshot.noiseType >= 0) { features.push('聆听模式'); }
  if (functions.indexOf(0x57) >= 0) { features.push('均衡器'); }
  if (functions.indexOf(0xe1) >= 0) { features.push('连接偏好'); }
  if (functions.indexOf(0xe5) >= 0 && functions.indexOf(0xe6) >= 0) { features.push('空间音效'); }
  if (snapshot.touchType >= 0) { features.push('触控面板'); }
  if (functions.indexOf(0x23) >= 0) { features.push('关机'); }
  const lines: string[] = [
    '索尼耳机助手 · 兼容性报告',
    '型号：' + reportModel(snapshot.model),
    '固件版本：' + reportFirmware(snapshot.firmware),
    '',
    '耳机声明的能力',
    '已识别项目：' + (features.length > 0 ? features.join('、') : '暂无'),
    'MDR 功能 ID：' + (functions.length > 0 ? functions.map(hexByte).join(' ') : '暂无数据'),
  ];
  if (snapshot.eqCapability) {
    lines.push('均衡器规格：10 段，' + snapshot.eqPresets.length + ' 个预设');
  }
  lines.push('', '本次连接的读数');
  if (!hasPair || snapshot.battery >= 0) {
    lines.push('耳机电量：' + batteryReading(snapshot.battery, snapshot.charging));
  }
  if (hasPair) {
    lines.push('左耳电量：' + batteryReading(snapshot.leftBattery.level, snapshot.leftBattery.charging));
    lines.push('右耳电量：' + batteryReading(snapshot.rightBattery.level, snapshot.rightBattery.charging));
  }
  if (hasCase) { lines.push('充电盒电量：' + batteryReading(snapshot.caseBattery.level, snapshot.caseBattery.charging)); }
  lines.push('音频编码：' + codecName(snapshot.codec));
  lines.push('聆听模式：' + noiseReading(snapshot));
  lines.push('均衡器预设：' + eqPresetName(snapshot.eqPreset));
  if (functions.indexOf(0xe1) >= 0 || snapshot.priority >= 0) {
    const priorities = ['音质优先', '连接稳定优先', '模式 2'];
    lines.push('连接偏好：' + (priorities[snapshot.priority] || UNREAD));
  }
  if (snapshot.touchType >= 0) { lines.push('触控面板：' + switchReading(snapshot.touchValue)); }
  if (functions.indexOf(0xe5) >= 0 && functions.indexOf(0xe6) >= 0) {
    lines.push('空间音效：' + switchReading(snapshot.cinemaValue));
  }
  lines.push('', '控制写入效果需另行实测。');
  return lines.join('\n');
}

function switchReading(value: number): string {
  if (value === 0) { return '开启'; }
  return value === 1 ? '关闭' : UNREAD;
}
