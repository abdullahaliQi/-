#!/usr/bin/env node
'use strict';

/**
 * Generate the client-side copyable Apps Script from gas/Code.gs.
 * The admin secret is always replaced with the setup placeholder before the
 * source is embedded in the browser bundle.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'gas', 'Code.gs');
const outputPath = path.join(root, 'js', 'data', 'gas-template.js');
const source = fs.readFileSync(sourcePath, 'utf8');
const secretPattern = /^const SECRET_KEY = ("(?:\\.|[^"\\])*"|'.*');$/m;
const matches = source.match(secretPattern);

if (!matches) {
  throw new Error('Could not find exactly one top-level SECRET_KEY declaration in gas/Code.gs.');
}
if ((source.match(/^const SECRET_KEY = /gm) || []).length !== 1) {
  throw new Error('Expected exactly one SECRET_KEY declaration in gas/Code.gs.');
}

const safeSource = source.replace(secretPattern, 'const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";');
const generated = [
  '/* AUTO-GENERATED from gas/Code.gs by scripts/generate-gas-template.js. DO NOT EDIT BY HAND. */',
  `const GAS_CODE_SCRIPT = ${JSON.stringify(safeSource)};`,
  ''
].join('\n');

if (process.argv.includes('--check')) {
  const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : '';
  if (current !== generated) {
    console.error('GAS template is stale. Run: node scripts/generate-gas-template.js');
    process.exitCode = 1;
  } else {
    console.log('GAS template matches gas/Code.gs.');
  }
} else {
  fs.writeFileSync(outputPath, generated, 'utf8');
  console.log('Generated js/data/gas-template.js from gas/Code.gs.');
}
