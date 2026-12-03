import assert from 'node:assert/strict';
import test from 'node:test';
import { auditVault, parseNote } from '../client/public/ai-demo/lib/vault.js';
import { inspectFirmware, compareBytes, demoFirmware } from '../client/public/ai-demo/lib/firmware.js';
import { safeURL, validateRecords } from '../client/public/ai-demo/lib/records.js';

test('maps normal wiki and Markdown references to their original lines', () => {
  const note = parseNote('sample.md', '# Note\n[[Other]]\n\n[see](Other.md)\n');
  assert.deepEqual(note.refs.map(({kind,line})=>[kind,line]), [['wiki',2],['markdown',4]]);
  const audit = auditVault([{path:'sample.md',text:'[[Other#Intro]]'},{path:'Other.md',text:'# Intro'}],{complete:true});
  assert.equal(audit.issues.length,0);
  assert.equal(audit.edges.length,1);
});

test('refuses over-budget notes and accepts a subsequent ordinary input', () => {
  assert.throws(()=>parseNote('large.md','[[One]]\n'.repeat(4001)),/한도/);
  assert.throws(()=>parseNote('long.md','a'.repeat(17000)),/한도/);
  assert.equal(parseNote('small.md','hello').refs.length,0);
});

test('reports deferred CRC checks, valid checksums, short headers and normal byte differences', () => {
  const bytes=demoFirmware();
  assert.equal(inspectFirmware(bytes,{maxCrcBytes:0}).findings[0].status,'checksum-deferred');
  assert.equal(inspectFirmware(bytes).findings[0].status,'checksum-ok');
  assert.equal(inspectFirmware(bytes.subarray(0,20)).findings[0].status,'truncated');
  const modified=bytes.slice();modified[100]^=1;
  assert.equal(compareBytes(bytes,modified).changed,1);
});

test('validates research record links and collection sizes before rendering', () => {
  assert.equal(safeURL('file:///sample'), '');
  assert.equal(safeURL('https://account@example.test/'), '');
  assert.equal(safeURL('https://example.test/docs'), 'https://example.test/docs');
  assert.throws(()=>validateRecords(Array(201)), /200/);
});
