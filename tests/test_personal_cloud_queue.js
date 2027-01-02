const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    id, hidden: true, disabled: false, textContent: '', value: '', checked: false,
    dataset: {}, addEventListener() {}, parentElement: { title: '' }
  });
  return elements.get(id);
}
const connection = {
  business: { url: 'https://script.google.com/macros/s/BUSINESS/exec', secret: 'business-secret' },
  personal: { url: 'https://script.google.com/macros/s/PERSONAL/exec', secret: 'personal-secret' }
};
const context = {
  console,
  URL,
  JSON,
  Math,
  Date,
  Error,
  Promise,
  Set,
  Object,
  Array,
  String,
  Number,
  RegExp,
  AbortController,
  localStorage: { getItem: key => key === 'dashboard_cloud_connections_v1' ? JSON.stringify(connection) : null, setItem() {} },
  sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  navigator: { onLine: true },
  location: { reload() {} },
  confirm: () => true,
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  window: { addEventListener() {} },
  document: { getElementById: element, addEventListener() {}, dispatchEvent() {} },
  CustomEvent: function CustomEvent(type) { this.type = type; },
  workspaceCloud: { load: data => { context.loadedTasks = data; } },
  followupCloud: { load: data => { context.loadedRecords = data; } },
  jobsCloud: { load: data => { context.loadedJobs = data; } },
  loadedTasks: null, loadedRecords: null, loadedJobs: null,
  showToast() {}
};
vm.createContext(context);
const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'cloud-first.js'), 'utf8');
vm.runInContext(source, context, { filename: 'cloud-first.js' });

function reset(state = { tasks: [], records: [], jobs: [] }, revision = 'rev-0') {
  context.serverState = JSON.parse(JSON.stringify(state));
  context.serverRevision = revision;
  context.calls = [];
  context.fetchCloudJson = null;
  vm.runInContext(`
    cloudReady = true;
    personalRevision = ${JSON.stringify(revision)};
    personalData = ${JSON.stringify(state)};
    personalPendingCount = 0;
    personalBusy = false;
    personalConflict = false;
    personalQueue = Promise.resolve();
  `, context);
}
function setTransport(handler) {
  context.fetchCloudJson = async (url, options = {}) => handler(new URL(url), options);
}
function getStatus() { return element('personalSyncStatus').dataset.status; }

(async () => {
  // Concurrent saves from different personal modules are serialized, and each sees the latest revision.
  reset();
  let releaseFirst;
  let firstStartedResolve;
  const firstStarted = new Promise(resolve => { firstStartedResolve = resolve; });
  const firstGate = new Promise(resolve => { releaseFirst = resolve; });
  setTransport(async (_url, options) => {
    const method = options.method || 'GET';
    if (method === 'GET') return { ok: true, state: context.serverState, revision: context.serverRevision };
    const body = JSON.parse(options.body);
    context.calls.push({ method, body });
    if (context.calls.length === 1) {
      firstStartedResolve();
      await firstGate;
    }
    context.serverState = body.state;
    context.serverRevision = 'rev-' + context.calls.length;
    return { ok: true, revision: context.serverRevision };
  });
  const task = { id: 't-1', title: 'Task one' };
  const record = { id: 'r-1', subject: 'Follow-up one' };
  const saveTasks = vm.runInContext('savePersonalPart', context)('tasks', [task]);
  const saveRecords = vm.runInContext('savePersonalPart', context)('records', [record]);
  await firstStarted;
  assert.strictEqual(context.calls.length, 1, 'second personal write must wait in the queue');
  releaseFirst();
  await Promise.all([saveTasks, saveRecords]);
  assert.strictEqual(context.calls.length, 2, 'both queued writes should be sent');
  assert.strictEqual(context.calls[1].body.revision, 'rev-1', 'second write must use the first write revision');
  assert.strictEqual(context.calls[1].body.state.tasks[0].id, 't-1', 'second write must preserve first module data');
  assert.strictEqual(context.calls[1].body.state.records[0].id, 'r-1', 'second write must include the second module data');
  assert.strictEqual(getStatus(), 'saved', 'queue reports the final saved state');

  // If POST commits but its response is lost, GET verification recognizes the committed snapshot.
  reset({ tasks: [], records: [], jobs: [] }, 'rev-1');
  let committed = false;
  setTransport(async (_url, options) => {
    const method = options.method || 'GET';
    if (method === 'GET') return { ok: true, state: context.serverState, revision: context.serverRevision };
    const body = JSON.parse(options.body);
    context.calls.push({ method, body });
    if (!committed) {
      context.serverState = body.state;
      context.serverRevision = 'rev-2';
      committed = true;
      throw Error('simulated lost POST response');
    }
    throw Error('unexpected duplicate POST');
  });
  await vm.runInContext('savePersonalPart', context)('jobs', [{ id: 'j-1', name: 'Opportunity one' }]);
  assert.strictEqual(context.serverRevision, 'rev-2', 'committed write keeps the server revision');
  assert.strictEqual(context.calls.length, 1, 'a confirmed committed write must not be posted twice');

  // If the first POST did not commit and revision is unchanged, exactly one retry is safe.
  reset({ tasks: [], records: [], jobs: [] }, 'rev-2');
  let attempts = 0;
  setTransport(async (_url, options) => {
    const method = options.method || 'GET';
    if (method === 'GET') return { ok: true, state: context.serverState, revision: context.serverRevision };
    const body = JSON.parse(options.body);
    context.calls.push({ method, body });
    attempts++;
    if (attempts === 1) throw Error('simulated failure before commit');
    context.serverState = body.state;
    context.serverRevision = 'rev-3';
    return { ok: true, revision: context.serverRevision };
  });
  await vm.runInContext('savePersonalPart', context)('tasks', [{ id: 't-2', title: 'Task retry' }]);
  assert.strictEqual(attempts, 2, 'unchanged revision allows one retry');
  assert.strictEqual(context.serverState.tasks[0].id, 't-2', 'retry commits the queued payload');

  // A changed remote revision is a true cross-device conflict; no blind overwrite follows.
  reset({ tasks: [], records: [], jobs: [] }, 'rev-3');
  let reloadGetCalls = 0;
  let failOneReload = false;
  setTransport(async (_url, options) => {
    const method = options.method || 'GET';
    if (method === 'GET') {
      reloadGetCalls++;
      if (failOneReload && reloadGetCalls === 2) throw Error('temporary reload failure');
      return { ok: true, state: context.serverState, revision: context.serverRevision };
    }
    context.calls.push({ method, body: JSON.parse(options.body) });
    context.serverState = { tasks: [{ id: 'remote', title: 'Remote task' }], records: [], jobs: [] };
    context.serverRevision = 'rev-remote';
    failOneReload = true;
    return { ok: false, conflict: true, error: 'revision conflict' };
  });
  await assert.rejects(vm.runInContext('savePersonalPart', context)('tasks', [{ id: 'local', title: 'Local task' }]), /تغيّرت البيانات/);
  assert.strictEqual(getStatus(), 'conflict', 'conflict is visible in the sync status');
  assert.strictEqual(element('personalReload').hidden, false, 'conflict exposes explicit reload action');
  const requestsBeforeBlockedSave = context.calls.length;
  await assert.rejects(vm.runInContext('savePersonalPart', context)('records', [{ id: 'r-2', subject: 'Must not write' }]), /تعارض سابق/);
  assert.strictEqual(context.calls.length, requestsBeforeBlockedSave, 'writes stay blocked until explicit reload');

  // A temporary reload failure must leave the recovery action available.
  const firstReload = await vm.runInContext('reloadPersonalFromCloud()', context);
  assert.strictEqual(firstReload, false, 'temporary manual reload failure is reported');
  assert.strictEqual(element('personalReload').hidden, false, 'reload action remains available after a failed reload');

  // Explicit reload replaces all three personal datasets only after confirmation.
  const reloaded = await vm.runInContext('reloadPersonalFromCloud()', context);
  assert.strictEqual(reloaded, true, 'manual reload succeeds on retry');
  assert.strictEqual(context.loadedTasks[0].id, 'remote', 'tasks module is refreshed from remote');
  assert.deepStrictEqual(Array.from(context.loadedRecords), [], 'records module is refreshed');
  assert.strictEqual(vm.runInContext('personalConflict', context), false, 'reload clears conflict lock');
  assert.strictEqual(getStatus(), 'saved', 'reload restores saved status');

  // If a POST error cannot be verified, writes are locked rather than risking a stale overwrite.
  reset({ tasks: [], records: [], jobs: [] }, 'rev-4');
  setTransport(async (_url, options) => {
    if ((options.method || 'GET') === 'GET') throw Error('offline during verification');
    context.calls.push({ method: 'POST' });
    throw Error('lost response');
  });
  await assert.rejects(vm.runInContext('savePersonalPart', context)('tasks', [{ id: 't-3', title: 'Task uncertain' }]), /إيقاف عمليات الكتابة/);
  assert.strictEqual(vm.runInContext('personalConflict', context), true, 'uncertain commit locks writes');

  console.log('PERSONAL CLOUD QUEUE TESTS PASSED');
  console.log('- concurrent personal modules are serialized with revision chaining');
  console.log('- committed POST with lost response is verified without duplicate write');
  console.log('- confirmed non-commit retries once');
  console.log('- cross-device conflict blocks further writes and requires explicit reload');
  console.log('- manual reload refreshes all personal modules');
  console.log('- unverifiable POST outcome fails closed');
})().catch(error => { console.error(error); process.exitCode = 1; });
