const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('./sdk-typescript.cjs');

const source = fs.readFileSync(path.join(__dirname, '../entry/src/main/ets/protocol/BatteryRuntime.ts'), 'utf8');
const exportsForTest = {};
vm.runInNewContext(ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2021, module: ts.ModuleKind.CommonJS }
}).outputText, { exports: exportsForTest });
const { BatteryRuntime } = exportsForTest;
const runtime = new BatteryRuntime();
const minute = 60_000;
let time = minute;

function read(level, mode = 1, codec = 16, charging = false) {
  const saved = runtime.observe({ level, mode, codec, charging, time });
  time += minute;
  return saved;
}

function discharge(from, to, minutes, mode = 1, codec = 16) {
  for (let i = 1; i < minutes; i++) {
    assert.equal(read(from, mode, codec), false);
  }
  return read(to, mode, codec);
}

assert.equal(read(80), false);
assert.equal(discharge(80, 75, 90), true);
assert.equal(runtime.estimate(75, 1, 16).remainingMinutes, -1, 'One interval is insufficient');
assert.equal(discharge(75, 70, 90), true);
assert.equal(runtime.estimate(70, 1, 16).remainingMinutes, 1260);
assert.equal(runtime.estimate(70, 0, 16).remainingMinutes, -1, 'Do not reuse a different noise mode');
assert.equal(runtime.estimate(70, 1, 2).remainingMinutes, -1, 'Do not reuse a different codec');

assert.equal(discharge(70, 65, 90), true);
for (let level = 65; level > 50; level -= 5) {
  assert.equal(discharge(level, level - 5, 60), true);
}
const trend = runtime.estimate(50, 1, 16);
assert.equal(trend.earlierDrain, 10 / 3);
assert.equal(trend.recentDrain, 5);
assert.equal(trend.remainingMinutes, 600);

const history = runtime.serialize();
time += 10 * minute;
assert.equal(read(44), false, 'A sampling gap must not add a discharge');
assert.equal(read(36, 1, 16, true), false, 'Charging ends the interval');
assert.equal(read(30), false, 'The first reading after charging starts a new interval');
assert.equal(read(20, 1, 2), false, 'A codec change ends the interval');
assert.equal(read(15, 0, 2), false, 'A mode change ends the interval');
assert.equal(read(10, 0, 2), false, 'A sudden drop cannot create a credible estimate');
assert.equal(read(30, 0, 2), false, 'A battery increase restarts measurement');
runtime.resetInterval();
assert.equal(read(10, 0, 2), false, 'A reconnect cannot count unobserved discharge');
assert.equal(runtime.serialize(), history);
const restored = new BatteryRuntime();
restored.load(history);
assert.equal(restored.estimate(50, 1, 16).remainingMinutes, 600);
restored.load('[null,{},{"mode":1,"codec":16,"drop":6,"minutes":0}]');
assert.equal(restored.estimate(50, 1, 16).remainingMinutes, -1);
console.log('Battery forecast checks passed');
