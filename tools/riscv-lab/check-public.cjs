'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Machine } = require('./engine.cjs');

const page = fs.readFileSync(path.join(__dirname, '../../client/public/riscv-lab/index.html'), 'utf8').replaceAll('\r\n', '\n');
for (const name of ['engine.cjs', 'interface.js']) {
  const source = fs.readFileSync(path.join(__dirname, name), 'utf8').replaceAll('\r\n', '\n');
  assert.ok(page.includes(source), `Published RISC-V lab differs from ${name}`);
}
const programs = JSON.parse(page.match(/<script type="application\/json" id="program-data">([\s\S]*?)<\/script>/)[1]);
const exits = { sum: 21, stack: 29, copy: 6, edges: 42 };
assert.deepEqual(programs.map(program => program.id).sort(), Object.keys(exits).sort());
for (const program of programs) {
  const machine = new Machine(program);
  assert.equal(machine.memory.length, 128 * 1024);
  assert.throws(() => machine.fetch(0));
  assert.throws(() => machine.store(program.entry, 4, 0));
  assert.throws(() => machine.load(machine.memory.length, 1, false));
  for (let steps = 0; steps < 1000 && machine.exit === null && machine.trap === null; steps++) machine.step();
  assert.equal(machine.trap, null);
  assert.equal(machine.exit, exits[program.id]);
  assert.deepEqual(Buffer.from(machine.stdout), Buffer.from(machine.memory.slice(0x12000, 0x12010)));
  assert.equal(machine.step(), null);
}
console.log('All four published RV32I examples, memory permissions, exit values and output buffers passed.');
