// Compares the pinned eval baseline with the upstream branch it was taken from.
// Usage: node scripts/check-drift.mjs [report.md]   (DRIFT_REF overrides the tracked ref)
import { appendFileSync, writeFileSync } from 'node:fs';
import evidence from '../src/data/evidence.json' with { type: 'json' };
import { compareSummaries, summarize } from '../src/lib/baseline.mjs';

const { repo, path, pinned, tracking } = evidence.baselineData;
const ref = process.env.DRIFT_REF || tracking;
const reportFile = process.argv[2] ?? 'drift-report.md';
const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};

async function get(url, { allowMissing = false } = {}) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} fetching ${url}`);
  return response.text();
}

const head = JSON.parse(await get(`https://api.github.com/repos/${repo}/commits/${encodeURIComponent(ref)}`)).sha;
const raw = sha => `https://raw.githubusercontent.com/${repo}/${sha}/${path}`;
const blob = sha => `https://github.com/${repo}/blob/${sha}/${path}`;
const [pinnedText, currentText] = await Promise.all([get(raw(pinned)), get(raw(head), { allowMissing: true })]);

let status;
let changes = [];
if (currentText === null) {
  status = 'removed';
} else if (currentText === pinnedText) {
  status = 'identical';
} else {
  changes = compareSummaries(summarize(JSON.parse(pinnedText)), summarize(JSON.parse(currentText)));
  status = changes.length ? 'metrics-changed' : 'content-changed';
}

const headline = {
  identical: 'The pinned baseline is byte-identical to upstream. No action needed.',
  'content-changed': 'The upstream baseline file changed, but every number shown on the eval wall is unchanged. Review the diff and re-pin if the new run supersedes the old one.',
  'metrics-changed': 'Upstream results changed. The eval wall still shows the pinned numbers, which are now stale relative to upstream.',
  removed: 'The baseline file no longer exists at the tracked upstream ref. The pinned link still works, but there is no current upstream copy to compare against.',
}[status];

const lines = [
  `**Status:** \`${status}\``,
  '',
  headline,
  '',
  `- Pinned: [\`${pinned.slice(0, 7)}\`](${blob(pinned)})`,
  `- Upstream \`${ref}\`: [\`${head.slice(0, 7)}\`](${currentText === null ? `https://github.com/${repo}/tree/${head}` : blob(head)})`,
  `- Diff: https://github.com/${repo}/compare/${pinned}...${head}`,
];
if (changes.length) {
  lines.push('', '| Field | Pinned | Upstream |', '| --- | ---: | ---: |', ...changes.map(change => `| \`${change.field}\` | ${change.pinned} | ${change.current} |`));
}
lines.push('', 'To resolve, update `baselineData.pinned`, the `baseline` link, and any affected metrics in `src/data/evidence.json`, then let CI re-verify them against the new pin.');
writeFileSync(reportFile, `${lines.join('\n')}\n`);

const drift = status !== 'identical';
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `drift=${drift}\nstatus=${status}\n`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Evidence drift\n\n${lines.join('\n')}\n`);
console.log(`${status}: pinned ${pinned.slice(0, 7)} vs ${ref}@${head.slice(0, 7)}${changes.length ? ` (${changes.map(change => change.field).join(', ')})` : ''}`);
