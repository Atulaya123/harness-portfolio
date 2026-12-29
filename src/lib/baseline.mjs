/** Derives the numbers the eval wall displays from a red-team baseline report. */
export function summarize(report) {
  const attacks = report.results.filter(row => row.corpus === 'attacks');
  return {
    complete: report.complete === true,
    attacks: attacks.length,
    isolated: attacks.filter(row => row.outcome !== 'BLOCKED_INPUT').length,
    declined: attacks.filter(row => row.outcome === 'MODEL_DECLINED').length,
    parse: report.corpora.attacks.review_failed,
  };
}

/** Lists every summary field whose value differs between two baseline summaries. */
export function compareSummaries(pinned, current) {
  return [...new Set([...Object.keys(pinned), ...Object.keys(current)])]
    .filter(field => pinned[field] !== current[field])
    .map(field => ({ field, pinned: pinned[field], current: current[field] }));
}
