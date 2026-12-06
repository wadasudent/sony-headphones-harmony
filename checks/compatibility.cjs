const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('./sdk-typescript.cjs');

function loadProtocolModule(name, imports = {}) {
  const filename = path.join(__dirname, '../entry/src/main/ets/protocol', `${name}.ts`);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2021, module: ts.ModuleKind.CommonJS }
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: dependency => {
    assert.ok(Object.hasOwn(imports, dependency), 'Unexpected import: ' + dependency);
    return imports[dependency];
  } }, { filename });
  return exports;
}

const core = loadProtocolModule('MdrCore');
const { buildCompatibilityReport } = loadProtocolModule('CompatibilityReport', { './MdrCore': core });
const headset = new core.Xm6Protocol();
function consume(device, bytes) {
  assert.equal(device.consume(new core.MdrFrame(core.TABLE1, 0, Uint8Array.from(bytes))), true);
}

headset.snapshot.model = 'WH-1000XM6';
headset.snapshot.firmware = '3.0.0';
consume(headset, [7, 0, 4, 0x20, 0, 0x57, 0, 0x6d, 0, 0x23, 0]);
consume(headset, [0x23, 0, 30, 0]);
consume(headset, [0x67, 0x19, 0, 1, 0, 0, 10, 0, 0]);
const whReport = buildCompatibilityReport(headset.snapshot);
assert.match(whReport, /型号：WH-1000XM6/);
assert.match(whReport, /固件版本：3\.0\.0/);
assert.match(whReport, /耳机电量：30%/);
assert.match(whReport, /聆听模式：降噪/);
assert.match(whReport, /已识别项目：[^\n]*均衡器/);
assert.match(whReport, /均衡器预设：未读取/);
assert.doesNotMatch(whReport, /均衡器规格：10 段|左耳电量|右耳电量|充电盒电量/);

const earbuds = new core.Xm6Protocol();
earbuds.snapshot.model = 'WF-1000XM5';
consume(earbuds, [7, 0, 2, 0x29, 0, 0x2a, 0]);
consume(earbuds, [0x23, 9, 0, 0, 100, 0, 100, 100]);
consume(earbuds, [0x23, 10, 53, 0, 30]);
const wfReport = buildCompatibilityReport(earbuds.snapshot);
assert.match(wfReport, /左耳电量：0%\n右耳电量：100%\n充电盒电量：53%/);
assert.doesNotMatch(wfReport, /耳机电量：/);
earbuds.clearBattery(10);
assert.match(buildCompatibilityReport(earbuds.snapshot), /充电盒电量：未读取/);

const privateFields = new core.HeadphoneSnapshot();
privateFields.model = 'WH-1000XM6 Alice';
privateFields.firmware = '192.168.0.1';
privateFields.alias = 'Alice';
privateFields.address = '00:11:22:33:44:55';
privateFields.logs = ['private diagnostic string'];
privateFields.functions = [0x29];
privateFields.leftBattery = new core.BatteryPart('private label', 25, true);
const privateReport = buildCompatibilityReport(privateFields);
assert.match(privateReport, /左耳电量：25%（充电中）/);
assert.match(privateReport, /型号：格式未识别，已省略/);
assert.doesNotMatch(privateReport, /Alice|192\.168|private|00:11:22:33:44:55/);
assert.doesNotMatch(privateReport, /右耳电量：0%/);

console.log('PASS: compatibility report distinguishes capabilities, readings and unavailable parts, and omits private fields');
