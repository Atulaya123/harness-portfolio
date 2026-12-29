# The Evidence Room

Atulya Vaibhav Rai’s interactive portfolio, built around a simple rule: **if the site cannot point to evidence, it does not make the claim.** The site is static Astro and TypeScript with plain CSS and browser-local interactions. It requires no model account, API keys, analytics, backend, or paid hosting.

[Live site](https://atulaya123.github.io/harness-portfolio/) · [Project case study](docs/case-study.md)

## Run locally

Use Node 24 (`nvm use`), then:

```sh
npm ci
npm run dev
```

For the release checks (the build's HTML audit reads the page in Chromium, so install it first):

```sh
npx playwright install chromium
npm audit --audit-level=high
npm run check
npm run build
npm run test:links
npm run test:e2e
npm run test:lighthouse
```

Playwright can save desktop and mobile captures of each section plus the full page: `SCREENSHOT_DIR="$PWD/test-results/screenshots" npm run test:e2e`. Lighthouse uses an installed Chrome; set `CHROME_PATH` if it cannot find yours.

## The site verifies itself

| Surface | Evidence and failure behavior |
| --- | --- |
| **Ask my CV** | `src/data/claims.json` contains individually reviewed, verbatim CV excerpts. `src/data/replays.json` records actual deterministic harness runs, not LLM generations. A reply must match its exact claim ID and quote or the browser shows a refusal. Typed questions support bounded topic aliases rather than open-ended intent detection. |
| **Boundary sandbox** | Visitor text is kept in a typed data field and displayed through `textContent`, not parsed as markup or executed. There is no network or model call. Playwright replays every payload in `src/data/payloads.json` through both inputs and fails on any execution, DOM growth, navigation, dialog, or request. The count shown on the page is checked against that file. This demonstrates a boundary, not model robustness. |
| **Eval wall** | Every row carries an immutable public GitHub source. `test:links` additionally compares baseline numerators and denominators against the pinned public JSON. `baselineData` in `evidence.json` names the pinned commit and the upstream branch the daily drift check follows. Counts from the local corpus are not production rates. |
| **Trace viewer** | The observed trace is an excerpt of recorded worker events. The failure-path trace is clearly labeled illustrative and separates the typed failure and escalation branches. |
| **Career and contacts** | Displayed names, employers, roles and dates match public CV excerpts. The only contact targets are email, GitHub and LinkedIn. |

`npm run build` first tests replay reproducibility and the evidence schema. It then loads the generated HTML in Chromium with scripts and network disabled, the same static page a visitor's browser parses, and rejects unmapped quotes, mismatched metric values, missing evidence links, unverified trace data, telephone links, new unsourced numbers in editorial prose, and changes to the reviewed editorial text inventory. In CI, this audit is followed by link and baseline checks, browser interaction, payload battery, no-JavaScript and axe checks, and Lighthouse budgets. This is an enforceable provenance contract, not an automated semantic fact-checker: a human still reviews the public-safe CV extraction, metric descriptions and source scope. `editorial.json` is only for non-factual interface copy. Never use it to approve a new career claim or result.

To add evidence, add a reviewed excerpt or a measured row with a pinned source. To rerun recorded CV fixtures, run `node scripts/record-replays.mjs`. After reviewing a non-factual copy change, regenerate the editorial inventory using `npx astro build` followed by `node scripts/audit-html.mjs --print-editorial`, then review the inventory diff. Matrices use the optional `matrices` array in `evidence.json`: each matrix has an immutable source, row and column labels, and rows of actual measured cells. Do not add incomplete or illustrative measurements to the eval wall.

## Privacy

The private CV is not a build input and is not checked in. The public export includes selected competency lines, the name, three role titles and date ranges, the employer name, and the three contact details. It omits the phone, home address and location qualifiers, the summary, employer details and internal metrics, the detailed incident and support narrative, vendor and tenant implementation details, the unrelated internship and project, the CV project writeups, education, certifications, the full skills list, all other competency bullets, and any claim-discipline notes. The final contact addresses and excerpt selection are for review before publication.

## Gates, drift and supply chain

- **Protected `main`.** `main` requires the `verify` job from GitHub Actions (app 15368). It must pass on an up-to-date branch, the rule applies to admins, history must be linear, and force-pushes and deletion are blocked. [PR #1](https://github.com/Atulaya123/harness-portfolio/pull/1) is the kept proof: a single altered CV quote failed the verifier, and both an admin merge and a direct admin push were refused.
- **Deploys.** `pages.yml` deploys on every push to `main`, which can only receive verified commits, and can also be run manually. The deploy build reruns the claims verifier, HTML audit and link check before uploading.
- **Evidence drift.** `evidence-drift.yml` runs daily, and on demand with an optional upstream ref. It runs `scripts/check-drift.mjs`, which compares the pinned baseline with upstream and reports `identical`, `content-changed`, `metrics-changed` or `removed`. Any status other than `identical` opens or updates a single `evidence-drift` issue. To resolve one, re-pin `baselineData` and the `baseline` link, update any affected metrics, and let CI verify them.
- **Dependencies.** CI fails on high or critical `npm audit` advisories and on `npm audit signatures` errors. Actions are pinned to commit SHAs, and Dependabot proposes weekly npm and Actions updates. The `overrides` in `package.json` force patched selector libraries into `svgo` only. Remove them once `svgo` depends on fixed releases.

## Publishing

The site is published under `Atulaya123` with **GitHub Actions** as the Pages source. Changes reach `main` through a branch whose `verify` check has passed.
