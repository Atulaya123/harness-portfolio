import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import cv from '../src/data/claims.json' with { type: 'json' };
import evidence from '../src/data/evidence.json' with { type: 'json' };
import payloads from '../src/data/payloads.json' with { type: 'json' };
import replays from '../src/data/replays.json' with { type: 'json' };
import { verifies } from '../src/lib/harness.mjs';
import { readRendered } from './lib/rendered.mjs';

const page = await readRendered();

assert.equal(page.title, `${cv.claims.name} — The Evidence Room`);
assert.equal(page.description, `A portfolio that fact-checks itself. Explore evidence, evals, and traces with ${cv.claims.name}.`);
assert.equal(page.telephoneLinks, 0, 'Phone links may not be published');
for (const { id, text } of page.claims) assert.ok(verifies(id, text), `Unverified rendered claim: ${id}`);

assert.deepEqual(page.contacts.map(contact => contact.id).sort(), ['email', 'github', 'linkedin']);
for (const { id, href } of page.contacts) {
  assert.equal(href, `${id === 'email' ? 'mailto:' : 'https://'}${cv.claims[id]}`);
}

assert.deepEqual(page.metrics.map(metric => metric.id), evidence.metrics.map(metric => metric.id));
for (const metric of evidence.metrics) {
  const card = page.metrics.find(rendered => rendered.id === metric.id);
  assert.equal(card.value, `${metric.value} / ${metric.total}`);
  assert.equal(card.label, metric.label);
  assert.equal(card.detail, metric.detail);
  assert.equal(card.href, evidence[metric.source]);
}

assert.equal(page.matrices.length, evidence.matrices.length);
for (const matrix of evidence.matrices) {
  const section = page.matrices.find(rendered => rendered.id === matrix.id);
  assert.ok(section, `Missing matrix ${matrix.id}`);
  assert.equal(section.label, matrix.label);
  assert.equal(section.context, matrix.context);
  assert.equal(section.source, matrix.source);
  assert.deepEqual(section.columns, matrix.columns);
  assert.deepEqual(section.rows, matrix.rows.map(row => ({ label: row.label, cells: row.cells.map(String) })));
}

assert.deepEqual(page.traces.map(trace => trace.id), evidence.traces.map(trace => trace.id));
for (const trace of evidence.traces) {
  const panel = page.traces.find(rendered => rendered.id === trace.id);
  assert.equal(panel.hidden, false, `Trace ${trace.id} must be readable without JavaScript`);
  assert.equal(panel.label, trace.label);
  assert.equal(panel.source, trace.source);
  assert.equal(panel.context, trace.context);
  assert.deepEqual(panel.steps, trace.steps.map((step, index) => ({
    index, event: step.event, state: step.state, detail: `${step.owner} · ${step.detail}`,
  })));
}

assert.deepEqual(page.replays, replays.map((replay, index) => ({ index, text: replay.question })));
assert.deepEqual(page.payloadCounts, [String(payloads.length)], 'Payload count must be derived from the tested battery');

assert.ok(page.editorial.every(line => !/\d/.test(line)), 'Unsourced number in editorial copy');
if (process.argv.includes('--print-editorial')) {
  console.log(JSON.stringify(page.editorial, null, 2));
} else {
  const reviewed = JSON.parse(readFileSync('src/data/editorial.json', 'utf8'));
  assert.deepEqual(page.editorial, reviewed, 'New rendered copy needs evidence or explicit editorial review');
  console.log('Rendered claims, numbers, traces, payload count and editorial copy verified.');
}
