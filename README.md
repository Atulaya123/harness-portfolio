# The Evidence Room

Atulya Vaibhav Rai’s interactive portfolio, built around a simple rule: **if the site cannot point to evidence, it does not make the claim.** The site is static Astro and TypeScript with plain CSS and browser-local interactions. It requires no model account, API keys, analytics, backend, or paid hosting.

[Live site](https://atulaya123.github.io/harness-portfolio/) · [Project case study](docs/case-study.md)

## Run locally

Use Node 22 (`nvm use`), then:

```sh
npm ci
npm run dev
```

For the release checks:

```sh
npm run check
npm run build
npm run test:links
npx playwright install chromium
npm run test:e2e
npm run test:lighthouse
```

Playwright can save desktop and mobile captures of each section plus the full page: `SCREENSHOT_DIR="$PWD/test-results/screenshots" npm run test:e2e`. Lighthouse uses an installed Chrome; set `CHROME_PATH` if it cannot find yours.

## The site verifies itself

| Surface | Evidence and failure behavior |
| --- | --- |
| **Ask my CV** | `src/data/claims.json` contains individually reviewed, verbatim CV excerpts. `src/data/replays.json` records actual deterministic harness runs, not LLM generations. A reply must match its exact claim ID and quote or the browser shows a refusal. Typed questions support bounded topic aliases rather than open-ended intent detection. |
| **Boundary sandbox** | Visitor text is kept in a typed data field and displayed through `textContent`, not parsed as markup or executed. There is no network or model call. This demonstrates a boundary, not model robustness. |
| **Eval wall** | Every row carries an immutable public GitHub source. `test:links` additionally compares baseline numerators and denominators against the pinned public JSON. Counts from the local corpus are not production rates. |
| **Trace viewer** | The observed trace is an excerpt of recorded worker events. The failure-path trace is clearly labeled illustrative and separates the typed failure and escalation branches. |
| **Career and contacts** | Displayed names, employers, roles and dates match public CV excerpts. The only contact targets are email, GitHub and LinkedIn. |

`npm run build` first tests replay reproducibility and the evidence schema. It then parses the generated HTML and rejects unmapped quotes, mismatched metric values, missing evidence links, unverified trace data, telephone links, new unsourced numbers in editorial prose, and changes to the reviewed editorial text inventory. In CI, this audit is followed by link and baseline checks, browser interaction and axe checks, and Lighthouse budgets. This is an enforceable provenance contract, not an automated semantic fact-checker: a human still reviews the public-safe CV extraction, metric descriptions and source scope. `editorial.json` is only for non-factual interface copy. Never use it to approve a new career claim or result.

To add evidence, add a reviewed excerpt or a measured row with a pinned source. To rerun recorded CV fixtures, run `node scripts/record-replays.mjs`. After reviewing a non-factual copy change, regenerate the editorial inventory using `npx astro build` followed by `node scripts/audit-html.mjs --print-editorial`, then review the inventory diff. Matrices use the optional `matrices` array in `evidence.json`: each matrix has an immutable source, row and column labels, and rows of actual measured cells. Do not add incomplete or illustrative measurements to the eval wall.

## Privacy and publishing

The private CV is not a build input and is not checked in. The public export includes selected competency lines, the name, three role titles and date ranges, the employer name, and the three contact details. It omits the phone, home address and location qualifiers, the summary, employer details and internal metrics, the detailed incident and support narrative, vendor and tenant implementation details, the unrelated internship and project, the CV project writeups, education, certifications, the full skills list, all other competency bullets, and any claim-discipline notes. The final contact addresses and excerpt selection are for review before publication.

The site is published under `Atulaya123`, with **GitHub Actions** as the Pages source. After pushing reviewed changes to `main`, run **Deploy portfolio to Pages** manually. GitHub supplies the correct project subpath. A push alone does not deploy the site.
