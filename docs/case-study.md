# The Evidence Room: building a portfolio that verifies its own claims

[Live site](https://atulaya123.github.io/harness-portfolio/) · [Source repository](https://github.com/Atulaya123/harness-portfolio)

## What we set out to build

A portfolio about harness engineering should let visitors see the harness work. Rather than use a chatbot that might improvise an answer about Atulya's experience, we built around one rule: **show the evidence or refuse the claim**. The same rule applies to the site itself: the build checks whether what it renders matches the evidence it cites.

We used Astro, TypeScript, and plain CSS to build a responsive, ops-console-style site. GitHub Pages serves it as static files. The interactive demos run in the browser without a live model, backend, API key, or paid hosting.

## What visitors can try

| Feature | What it demonstrates |
| --- | --- |
| **Ask my CV** | The Kafka replay returns a verbatim quote from the [public CV excerpts](../src/data/claims.json). The AWS replay says "No evidence in source." The preset runs are recorded outputs of the deterministic matcher, not model generations. Typed questions use the same bounded topic matching, and the verifier checks the quote against its exact claim ID before displaying it. |
| **Break it** | Pasted text is wrapped in an envelope marked `untrusted` and displayed as text, not interpreted as HTML or executed. Every CI run replays 24 known script-injection and prompt-injection payloads through both inputs and fails if any of them executes. This demonstrates a data boundary; it does not test whether a model would follow an instruction. |
| **Eval wall** | Three measurements link to the [pinned public PR review baseline](https://github.com/Atulaya123/ai-pr-review-agent/blob/9c3759a87bbe92fe3a56914c759b82c2cf14842d/docs/redteam/baseline.md#attack-outcomes): 55 of 60 inputs reached the model inside the boundary, zero of 60 were classified as model declines, and 13 of 60 produced typed review failures. These are local corpus results, not production rates or proof of model resistance. A daily job checks whether the upstream baseline has moved on from the pinned copy. The data format can accept future measured matrices without adding placeholder results. |
| **Trace replay** | The observed view shows two recorded worker events, not a complete production trace. A separately labeled sample shows fan-out, retry, and two alternative outcomes: parse failure stops publication; valid output can reach the human-escalation gate. The local parse failure did not reproduce in the observed deployed run. |
| **Career ledger** | Names, roles, employer, and dates come from reviewed CV excerpts. Only email, GitHub, and LinkedIn were published as contacts. The private CV, phone number, home address, and internal employer details were not published. |

## How the site checks itself

1. **Verify the inputs.** Before Astro builds the site, [the verifier tests](../scripts/verify.test.mjs) reproduce the recorded CV runs, reject modified quotes and unsupported questions, and check that measurements and traces have pinned public sources.
2. **Audit the output.** After Astro renders, [the HTML audit](../scripts/audit-html.mjs) loads the built page in Chromium with scripts and network disabled and compares it against the evidence data. Changed quotes, metric values, or source links fail the build, as do telephone links, new unsourced numbers in editorial copy, and changes to the reviewed editorial text inventory.
3. **Check sources and behavior in CI.** [The link check](../scripts/check-links.mjs) validates local anchors and public GitHub links, and compares the baseline counts with the pinned JSON. Playwright exercises both desktop and mobile layouts, replays the payload battery, and loads the page with JavaScript off. axe checks accessibility, and Lighthouse enforces performance and page-weight budgets.

We tested the failure path by changing a rendered CV quote and inserting an unsupported statistic. Both changes were rejected. This verifies provenance and consistency, not the truth of the underlying CV or the interpretation of a result. Selecting public-safe excerpts and reviewing what the source actually supports still require human judgment.

## What shipped

We built and verified the site locally, captured desktop and mobile screenshots, then published it after approval through a [manual GitHub Pages deployment](https://github.com/Atulaya123/harness-portfolio/actions/runs/52582978422). Both launch commits were authored and committed as `Atulaya123`, and the repository and Pages site were published from that account.

At launch, the four verifier tests and eight Playwright checks passed, and [GitHub Actions CI](https://github.com/Atulaya123/harness-portfolio/actions/runs/52582965025) passed too. On the live site, we exercised the supported CV answer, the refusal, the untrusted-text envelope, and the trace switch.

## Hardening after launch

After launch, we listed four ways to move the site from "verified once" to verified on every change. All four are now built.

1. **The gates are enforced, not advisory.** `main` requires the `verify` check from GitHub Actions, must be up to date before merging, and applies those rules to admins too. It also requires linear history and blocks force-pushes and deletion. To prove it, [PR #1](https://github.com/Atulaya123/harness-portfolio/pull/1) changed a single public CV quote. The claims verifier failed in CI, `gh pr merge --admin` was refused, and a direct admin push to `main` was rejected with `GH006`. The PR is closed unmerged and kept as the record. Pages now deploys on every push to `main`, and the deploy build reruns the verifier and audit before uploading.
2. **Evidence drift is detected.** [A daily workflow](../.github/workflows/evidence-drift.yml) compares the pinned baseline with upstream `master` and opens or updates an `evidence-drift` issue when the file changes, a displayed number changes, or the file disappears. Before shipping, it was run against three real upstream refs: `master` (identical), the earlier baseline commit (content changed, displayed numbers unchanged), and a branch without the file (removed). A unit test covers the changed-number case.
3. **The boundary claim is measured.** [The payload battery](../src/data/payloads.json) holds 24 known payloads: script tags, event handlers, `javascript:` URLs, context breakouts, encoded and mutation-XSS forms, navigation hijacks, and prompt-injection delimiter spoofs. [The Playwright test](../tests/site.spec.ts) sends every payload through both inputs and fails on any script execution, DOM growth, navigation, dialog, or network request. To confirm the test can catch a real bug, we temporarily rendered the envelope with `innerHTML`; the test failed on the first payload. The count shown on the site is checked against the battery at build time.
4. **The evidence works without JavaScript.** All quotes, eval rows, and both traces render as static HTML. Controls that can't work without script are hidden, and a short notice explains why. A Playwright test loads the page with JavaScript disabled and checks this on desktop and mobile.

**Supply chain.** The site moved to Astro 7, which cleared the critical advisory. The HTML audit now uses Chromium instead of cheerio, which removed cheerio's vulnerable parser chain. Patched versions of `svgo`'s selector libraries are forced with scoped overrides; a direct `svgo` optimization check confirmed they still work. `npm audit` reports zero vulnerabilities. CI fails on any high or critical advisory and on registry signature or provenance errors; that check is why the build moved to Node 24. Every action is pinned to a full commit SHA, and Dependabot proposes weekly npm and Actions updates.

**Remaining limits.** The payload battery runs in Chromium only. Drift detection follows one upstream branch, and GitHub pauses scheduled workflows after 60 days without repository activity. Passing checks show that the site matches its sources, not that the sources are true.

See the [README](../README.md) for local commands, evidence updates, and redeployment instructions.
