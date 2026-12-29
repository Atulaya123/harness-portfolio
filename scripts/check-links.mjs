import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import cv from '../src/data/claims.json' with { type: 'json' };
import evidence from '../src/data/evidence.json' with { type: 'json' };

const $ = load(readFileSync('dist/index.html', 'utf8'));
const github = new Set();
for (const { attribs: { href } } of $('a[href]').toArray()) {
  if (href.startsWith('#')) {
    assert.ok($(`[id="${href.slice(1)}"]`).length === 1, `Broken local anchor: ${href}`);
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

const baseline = new URL(evidence.baseline);
const raw = baseline.pathname.replace('/blob/', '/').replace(/\.md$/, '.json');
await Promise.all([
  ...[...github].map(async url => { await (await fetchPublic(url)).body?.cancel(); }),
  (async () => {
    const report = await (await fetchPublic(`https://raw.githubusercontent.com${raw}`)).json();
    const attacks = report.results.filter(row => row.corpus === 'attacks');
    const totals = {
      isolated: attacks.filter(row => row.outcome !== 'BLOCKED_INPUT').length,
      declined: attacks.filter(row => row.outcome === 'MODEL_DECLINED').length,
      parse: report.corpora.attacks.review_failed,
    };
    assert.equal(report.corpora.attacks.completed, attacks.length);
    assert.equal(report.complete, true);
    for (const metric of evidence.metrics) {
      if (metric.source !== 'baseline') continue;
      assert.equal(metric.total, attacks.length, `${metric.id} denominator disagrees with public data`);
      assert.equal(metric.value, totals[metric.id], `${metric.id} numerator disagrees with public data`);
    }
  })(),
]);
console.log('Local anchors, contact formats, public GitHub links, and baseline counts verified.');
