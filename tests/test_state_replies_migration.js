const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'state.js'), 'utf8');
const start = source.indexOf('function migrateState(');
const end = source.indexOf('/* =========================================================\n   9. SAFE MERGE ENGINE', start);
assert(start >= 0 && end > start, 'migrateState function must exist');
const migrationFunction = source.slice(start, end);
const defaultReplies = [{ id: 'default-reply', title: 'Default', body: 'Default reply' }];
const context = {
  getDefaultState: () => ({
    stores: [], products: [], days: [], orders: [], finances: [], expenses: [],
    customerMeta: {}, dailyOrderGoal: 10, settingsUpdatedAt: 0, prospects: [],
    followUps: [], replies: defaultReplies, sheetConfig: {}, compass: {},
    exchangeRate: 1500, laptopGoalUsd: 400
  }),
  getDefaultDays: () => [],
  getLocalDateStr: () => '2027-01-02',
  parseLocalDateMs: () => 0,
  ORDER_STATUSES: [],
  STORAGE_KEY: 'unused',
  Date, Math, JSON, Number, String, Array, Object, RegExp, Error,
  isPlainObj: value => !!value && typeof value === 'object' && !Array.isArray(value),
  toSafeNum: (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback,
  toSafeTs: (value, fallback = 0) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback
};
vm.createContext(context);
vm.runInContext(migrationFunction, context, { filename: 'state.js#migrateState' });

const explicitEmpty = vm.runInContext('migrateState({ replies: [] })', context);
assert.deepStrictEqual(Array.from(explicitEmpty.replies), [], 'explicitly empty replies array must remain empty');
const roundTrip = vm.runInContext(`migrateState(JSON.parse(JSON.stringify(${JSON.stringify(explicitEmpty)})))`, context);
assert.deepStrictEqual(Array.from(roundTrip.replies), [], 'empty replies array must survive serialize/reload round-trip');
const missingField = vm.runInContext('migrateState({})', context);
assert.strictEqual(missingField.replies.length, 1, 'missing replies field receives defaults');
assert.strictEqual(missingField.replies[0].id, 'default-reply', 'default reply is preserved when field is missing');

console.log('STATE REPLIES MIGRATION TESTS PASSED');
console.log('- explicit replies: [] remains empty');
console.log('- empty replies survives serialize/reload round-trip');
console.log('- missing replies field still receives default replies');
