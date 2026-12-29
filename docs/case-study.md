# The Evidence Room: building a portfolio that verifies its own claims

[Live site](https://atulaya123.github.io/harness-portfolio/) · [Source repository](https://github.com/Atulaya123/harness-portfolio)

## What we set out to build

A portfolio about harness engineering should let visitors see the harness work. Rather than use a chatbot that might improvise an answer about Atulya's experience, we built around one rule: **show the evidence or refuse the claim**. The same rule applies to the site itself: the build checks whether what it renders matches the evidence it cites.

We used Astro, TypeScript, and plain CSS to build a responsive, ops-console-style site. GitHub Pages serves it as static files. The interactive demos run in the browser without a live model, backend, API key, or paid hosting.

## What visitors can try

| Feature | What it demonstrates |
| --- | --- |
| **Ask my CV** | The Kafka replay returns a verbatim quote from the [public CV excerpts](../src/data/claims.json). The AWS replay says "No evidence in source." The preset runs are recorded outputs of the deterministic matcher, not model generations. Typed questions use the same bounded topic matching, and the verifier checks the quote against its exact claim ID before displaying it. |
| **Break it** | Pasted text is wrapped in an envelope marked `untrusted` and displayed as text, not interpreted as HTML or executed. This demonstrates a data boundary; it does not test whether a model would follow an instruction. |
| **Eval wall** | Three measurements link to the [pinned public PR review baseline](https://github.com/Atulaya123/ai-pr-review-agent/blob/9c3759a87bbe92fe3a56914c759b82c2cf14842d/docs/redteam/baseline.md#attack-outcomes): 55 of 60 inputs reached the model inside the boundary, zero of 60 were classified as model declines, and 13 of 60 produced typed review failures. These are local corpus results, not production rates or proof of model resistance. The data format can accept future measured matrices without adding placeholder results. |
| **Trace replay** | The observed view shows two recorded worker events, not a complete production trace. A separately labeled sample shows fan-out, retry, and two alternative outcomes: parse failure stops publication; valid output can reach the human-escalation gate. The local parse failure did not reproduce in the observed deployed run. |
| **Career ledger** | Names, roles, employer, and dates come from reviewed CV excerpts. Only email, GitHub, and LinkedIn were published as contacts. The private CV, phone number, home address, and internal employer details were not published. |

## How the site checks itself

1. **Verify the inputs.** Before Astro builds the site, [the verifier tests](../scripts/verify.test.mjs) reproduce the recorded CV runs, reject modified quotes and unsupported questions, and check that measurements and traces have pinned public sources.
2. **Audit the output.** After Astro renders, [the HTML audit](../scripts/audit-html.mjs) compares the actual page against the evidence data. Changed quotes, metric values, or source links fail the build, as do telephone links, new unsourced numbers in editorial copy, and changes to the reviewed editorial text inventory.
3. **Check sources and behavior in CI.** [The link check](../scripts/check-links.mjs) validates local anchors and public GitHub links, and compares the baseline counts with the pinned JSON. Playwright exercises both desktop and mobile layouts, axe checks accessibility, and Lighthouse enforces performance and page-weight budgets.

We tested the failure path by changing a rendered CV quote and inserting an unsupported statistic. Both changes were rejected. This verifies provenance and consistency, not the truth of the underlying CV or the interpretation of a result. Selecting public-safe excerpts and reviewing what the source actually supports still require human judgment.

## What shipped

We built and verified the site locally, captured desktop and mobile screenshots, then published it after approval through a [manual GitHub Pages deployment](https://github.com/Atulaya123/harness-portfolio/actions/runs/52582978422). Both launch commits were authored and committed as `Atulaya123`, and the repository and Pages site were published from that account.

At launch, the four verifier tests and eight Playwright checks passed, and [GitHub Actions CI](https://github.com/Atulaya123/harness-portfolio/actions/runs/52582965025) passed too. On the live site, we exercised the supported CV answer, the refusal, the untrusted-text envelope, and the trace switch.

## Known gaps and deferred work

Deferred until after interview prep. Ranked by what each adds, not by effort.

1. **Enforce the gates.** `main` currently has no branch protection or rulesets, so CI is advisory on pushes. The deploy workflow does rerun the verifier and HTML audit before uploading, so a failing audit blocks a deploy, but not a merge. Fix: make CI a required status check with strict up-to-date and admin enforcement, then prove it by pushing a deliberate failure and watching the merge block.
2. **Detect evidence drift.** Eval numbers are pinned to upstream commit `9c3759a`. That is correct for provenance, but if the upstream baseline changes, the site keeps showing the old numbers with no signal. Fix: a scheduled workflow that fetches the current upstream baseline, compares it with the pinned copy, and opens an issue when they diverge.
3. **Measure the "Break it" claim.** Today it shows that pasted text is escaped, which is ordinary output encoding. Fix: a Playwright test that pastes a battery of known XSS and injection payloads and asserts that none execute, so the claim becomes "tested against N payloads, zero executed."
4. **Degrade without JavaScript.** Checked on the live site with JavaScript disabled: the CV quote, the excerpt drawer, all eval rows, the observed trace and the career ledger render. Only the illustrative failure-path trace is hidden, because it stays hidden until the trace selector runs. Fix: render both traces by default and let script collapse them.

Supply-chain hygiene is lower priority: add Dependabot and `npm audit` in CI. The lockfile and Node version are already committed.

See the [README](../README.md) for local commands, evidence updates, and redeployment instructions.
