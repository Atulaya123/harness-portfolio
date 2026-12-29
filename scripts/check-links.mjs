import assert from 'node:assert/strict';
import cv from '../src/data/claims.json' with { type: 'json' };
import evidence from '../src/data/evidence.json' with { type: 'json' };
import { summarize } from '../src/lib/baseline.mjs';
import { readRendered } from './lib/rendered.mjs';

const { hrefs, ids } = await readRendered();
const github = new Set();
for (const href of hrefs) {
  if (href.startsWith('#')) {
    assert.equal(ids.filter(id => id === href.slice(1)).length, 1, `Broken local anchor: ${href}`);
  } else if (href.startsWith('mailto:')) {
    assert.equal(href, `mailto:${cv.claims.email}`);
    assert.match(cv.claims.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  } else {
    const url = new URL(href);
    assert.equal(url.protocol, 'https:');
    if (url.hostname === 'github.com') github.add(href);
    else assert.equal(href, `https://${cv.claims.linkedin}`);
  }
}

async function fetchPublic(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  assert.ok(response.ok, `${response.status} for ${url}`);
  return response;
}

const { repo, pinned, path } = evidence.baselineData;
await Promise.all([
  ...[...github].map(async url => { await (await fetchPublic(url)).body?.cancel(); }),
  (async () => {
    const report = await (await fetchPublic(`https://raw.githubusercontent.com/${repo}/${pinned}/${path}`)).json();
    const summary = summarize(report);
    assert.equal(summary.complete, true);
    assert.equal(report.corpora.attacks.completed, summary.attacks);
    for (const metric of evidence.metrics) {
      if (metric.source !== 'baseline') continue;
      assert.equal(metric.total, summary.attacks, `${metric.id} denominator disagrees with public data`);
      assert.equal(metric.value, summary[metric.id], `${metric.id} numerator disagrees with public data`);
    }
  })(),
]);
console.log('Local anchors, contact formats, public GitHub links, and baseline counts verified.');
