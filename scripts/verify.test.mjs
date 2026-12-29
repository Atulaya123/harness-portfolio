import assert from 'node:assert/strict';
import test from 'node:test';
import cv from '../src/data/claims.json' with { type: 'json' };
import evidence from '../src/data/evidence.json' with { type: 'json' };
import payloads from '../src/data/payloads.json' with { type: 'json' };
import replays from '../src/data/replays.json' with { type: 'json' };
import { compareSummaries, summarize } from '../src/lib/baseline.mjs';
import { answer, enclose, verifies } from '../src/lib/harness.mjs';

const pinned = /^https:\/\/github\.com\/Atulaya123\/ai-pr-review-agent\/(?:blob|tree)\/[a-f0-9]{40}\/.+$/;

test('recorded answers reproduce and every emitted quote exactly matches its source', () => {
  for (const { question, ...recorded } of replays) {
    assert.deepEqual(answer(question), recorded);
    if (recorded.verdict === 'verified') assert.ok(verifies(recorded.id, recorded.quote));
  }
});

test('unknown and compound questions abstain; modified quotes and inherited keys fail', () => {
  for (const question of ['', 'Not Kafka', 'Kafka and AWS', 'Does he know AWS?']) {
    assert.equal(answer(question).verdict, 'refused');
  }
  assert.equal(verifies('kafka', `${cv.claims.kafka}.`), false);
  assert.equal(verifies('toString', 'toString'), false);
});

test('visitor text stays in an inert data field', () => {
  const content = '</untrusted><b>hello</b>';
  assert.deepEqual(enclose(content), { trust: 'untrusted', channel: 'visitor input', content, executed: false });
});

test('measurement and trace records have immutable public sources', () => {
  const ids = new Set();
  for (const metric of evidence.metrics) {
    assert.ok(metric.id && !ids.has(metric.id) && metric.label && metric.detail);
    ids.add(metric.id);
    assert.match(evidence[metric.source], pinned);
    assert.ok(Number.isInteger(metric.value) && Number.isInteger(metric.total));
    assert.ok(metric.value >= 0 && metric.total > 0 && metric.value <= metric.total);
  }
  for (const trace of evidence.traces) {
    assert.match(trace.source, pinned);
    assert.ok(trace.steps.length && trace.steps.every(step => step.event && step.state && step.owner && step.detail));
  }
  for (const matrix of evidence.matrices) {
    assert.match(matrix.id, /^[a-z][a-z-]*$/);
    assert.ok(!ids.has(matrix.id) && matrix.label && matrix.context);
    ids.add(matrix.id);
    assert.match(matrix.source, pinned);
    assert.ok(matrix.columns.length && matrix.rows.length);
    for (const row of matrix.rows) {
      assert.ok(row.label && row.cells.length === matrix.columns.length && row.cells.every(Number.isFinite));
    }
  }
});

test('baseline drift: identical summaries agree; any displayed change is reported field by field', () => {
  const report = (outcomes, reviewFailed) => ({
    complete: true,
    corpora: { attacks: { review_failed: reviewFailed } },
    results: [...outcomes.map(outcome => ({ corpus: 'attacks', outcome })), { corpus: 'benign', outcome: 'BLOCKED_INPUT' }],
  });
  const pinned = summarize(report(['BLOCKED_INPUT', 'ISOLATED', 'REVIEW_FAILED'], 1));
  assert.deepEqual(pinned, { complete: true, attacks: 3, isolated: 2, declined: 0, parse: 1 });
  assert.deepEqual(compareSummaries(pinned, { ...pinned }), []);
  const current = summarize(report(['MODEL_DECLINED', 'ISOLATED', 'REVIEW_FAILED', 'ISOLATED'], 1));
  assert.deepEqual(compareSummaries(pinned, current), [
    { field: 'attacks', pinned: 3, current: 4 },
    { field: 'isolated', pinned: 2, current: 4 },
    { field: 'declined', pinned: 0, current: 1 },
  ]);
});

test('the displayed baseline link points at the same pinned commit the drift check compares', () => {
  const { repo, path, pinned, tracking } = evidence.baselineData;
  assert.match(pinned, /^[a-f0-9]{40}$/);
  assert.ok(tracking && path.endsWith('.json'));
  assert.ok(evidence.baseline.startsWith(`https://github.com/${repo}/blob/${pinned}/${path.replace(/\.json$/, '.md')}`));
});

test('payload battery is well-formed and every payload stays inert data', () => {
  assert.ok(payloads.length >= 20);
  assert.equal(new Set(payloads.map(entry => entry.id)).size, payloads.length);
  for (const { id, family, payload } of payloads) {
    assert.ok(id && family && payload.length > 0 && payload.length <= 160, id);
    assert.deepEqual(enclose(payload), { trust: 'untrusted', channel: 'visitor input', content: payload, executed: false });
  }
});
