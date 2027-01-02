'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'gas', 'Code.gs'), 'utf8');
const safeSource = source.replace(
  /^const SECRET_KEY = ("(?:\\.|[^"\\])*"|'.*');$/m,
  'const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";'
);
const templateContext = {};
vm.createContext(templateContext);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'data', 'gas-template.js'), 'utf8'), templateContext);
const template = vm.runInContext('GAS_CODE_SCRIPT', templateContext);

assert.strictEqual(template, safeSource, 'copyable GAS template must match gas/Code.gs except for the secret placeholder');
assert.match(template, /const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";/, 'client-side template must contain only the setup placeholder');
assert.doesNotMatch(template, /const SECRET_KEY = "(?!CHANGE_ME_TO_YOUR_SECRET)[^"]+";/, 'client-side template must never embed a deployment secret');

console.log('GAS TEMPLATE PARITY TEST PASSED');
console.log('- Browser template is generated from gas/Code.gs');
console.log('- Deployment secret is replaced with the setup placeholder');
