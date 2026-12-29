import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import cv from '../src/data/claims.json' with { type: 'json' };
import evidence from '../src/data/evidence.json' with { type: 'json' };
import replays from '../src/data/replays.json' with { type: 'json' };
import { verifies } from '../src/lib/harness.mjs';

const $ = load(readFileSync('dist/index.html', 'utf8'));
const clean = text => text.trim().replace(/\s+/g, ' ');
const normalized = selector => clean($(selector).text());

assert.equal(normalized('title'), `${cv.claims.name} — The Evidence Room`);
assert.equal($('meta[name=description]').attr('content'), `A portfolio that fact-checks itself. Explore evidence, evals, and traces with ${cv.claims.name}.`);
assert.equal($('[href^="tel:"]').length, 0, 'Phone links may not be published');
$('[data-claim]').each((_, element) => {
  const id = $(element).attr('data-claim');
  assert.ok(verifies(id, $(element).text().trim()), `Unverified rendered claim: ${id}`);
  $(element).empty();
});
const contacts = $('[data-contact]');
assert.deepEqual(contacts.map((_, element) => $(element).attr('data-contact')).get().sort(), ['email', 'github', 'linkedin']);
contacts.each((_, element) => {
  const id = $(element).attr('data-contact');
  assert.ok(['email', 'github', 'linkedin'].includes(id));
  assert.equal($(element).attr('href'), `${id === 'email' ? 'mailto:' : 'https://'}${cv.claims[id]}`);
});
assert.equal($('[data-metric]').length, evidence.metrics.length);
for (const metric of evidence.metrics) {
  const card = $(`[data-metric=${metric.id}]`);
  assert.equal(card.length, 1);
  assert.equal(clean(card.find('.metric-value').text()), `${metric.value} / ${metric.total}`);
  assert.equal(card.find('h3').text(), metric.label);
  assert.equal(card.find('p').last().text(), metric.detail);
  assert.equal(card.find('a').attr('href'), evidence[metric.source]);
  card.find('.metric-value, h3, p').empty();
}
assert.equal($('[data-matrix]').length, evidence.matrices.length);
for (const matrix of evidence.matrices) {
  const section = $(`[data-matrix=${matrix.id}]`);
  assert.equal(section.find('caption').text(), matrix.label);
  assert.equal(section.find('p').text(), matrix.context);
  assert.equal(section.find('a').attr('href'), matrix.source);
  assert.deepEqual(section.find('thead th').map((_, cell) => $(cell).text()).get(), matrix.columns);
  assert.equal(section.find('tbody tr').length, matrix.rows.length);
  section.find('tbody tr').each((i, row) => {
    assert.equal($(row).find('th').text(), matrix.rows[i].label);
    assert.deepEqual($(row).find('td').map((_, cell) => $(cell).text()).get(), matrix.rows[i].cells.map(String));
  });
  section.empty();
}
assert.equal($('[data-trace]').length, evidence.traces.length);
for (const trace of evidence.traces) {
  const panel = $(`[data-trace=${trace.id}]`);
  const context = panel.find('.trace-context');
  assert.equal(context.find('a').attr('href'), trace.source);
  assert.equal(clean(context.clone().children().remove().end().text()), trace.context);
  panel.find('.trace-context').remove();
  assert.equal(panel.find('[data-step]').length, trace.steps.length);
  trace.steps.forEach((step, i) => {
    const row = panel.find(`[data-step="${i}"]`);
    assert.equal(row.find('code').text(), step.event);
    assert.equal(row.find('.badge').text(), step.state);
    assert.equal(row.find('p').text(), `${step.owner} · ${step.detail}`);
    row.remove();
  });
}
assert.equal($('[data-replay]').length, replays.length);
$('[data-replay]').each((_, element) => {
  assert.equal($(element).text(), replays[Number($(element).attr('data-replay'))].question);
  $(element).empty();
});
$('script, style').remove();
const editorial = [...new Set($('body, body *').contents().toArray()
  .filter(node => node.type === 'text')
  .map(node => clean(node.data))
  .filter(Boolean))].sort();
assert.ok(editorial.every(line => !/\d/.test(line)), 'Unsourced number in editorial copy');
if (process.argv.includes('--print-editorial')) {
  console.log(JSON.stringify(editorial, null, 2));
} else {
  const reviewed = JSON.parse(readFileSync('src/data/editorial.json', 'utf8'));
  assert.deepEqual(editorial, reviewed, 'New rendered copy needs evidence or explicit editorial review');
  console.log('Rendered claims, numbers, traces and editorial copy verified.');
}
