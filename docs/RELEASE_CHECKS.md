# Release checks

The published 4.0 entry opens Expedition. The original Classic and its saves are still available via `?world=classic`. The transitional 169-room Classic snapshot is QA-only and is never a substitute for the public 95-room world.

Both existing PR and Pages triggers use the same checks:

* Node 24, the locked dependencies, typechecking and lint.
* The original Classic validator, then the complete 292-room Expedition to the throne under each of its three winds. Each must reach all 292 rooms through 44 stages, match the accepted 163-key sequence, and produce no errors or warnings. The expected sequence was recorded on the independently verified 4.0 source; intentional changes require review.
* The public native suite in four partitions and public Playwright in eight; the complete remaining historical population runs in separately named jobs. There is no global archive mode or passing-by-exclusion. The existing editor-only draft cases receive a real local DEV server; the other browser tests run against one production build, including generated images.
* The build is stamped with the commit and package version. Every browser partition and the Pages packaging job verify the digest of all files before use. No partial build is deployable. The existing `check` PR status and `build` → `deploy` Pages dependency are retained.

Why partition the tests? The earlier suite already contained 2,323 browser cases; a recent sample of 38 collected about 17 minutes of browser execution time, before the remainder of the suite. A 20-minute limit for static checks, native tests, build and the entire browser suite on one machine is not a useful release gate. The public matrices keep at most four browser workers active across two standard runners. The historical browser job starts after them with one worker. Partitions do not retry or discard failures. Runtime on GitHub will vary.

For a local replay use the normal repository commands, or pass the same partition options as CI:

```sh
npm ci
npm run typecheck
npm run lint
PAMIR_WORLD=classic FINAL=h_throne npm run validate
PAMIR_WORLD=expedition node --import tsx tools/verify-release-expedition.ts
npm test
GITHUB_SHA=$(git rev-parse HEAD) npm run build
GITHUB_SHA=$(git rev-parse HEAD) node --import tsx tools/check-release-artifact.ts
# Start the editor server in a separate terminal: npm run dev -- --host 127.0.0.1 --port 4193 --strictPort
PREVIEW_DEV_URL=http://127.0.0.1:4193 npm run e2e
```

### Public games and deliberately retained historical diagnostics

The public suite is the complete discovered suite minus an explicitly reviewed ledger of legacy test IDs. It includes Classic 95, Expedition 292, Atlas preview, Rush, editor, saves, shell and other shared behavior. An old room name is not enough to classify a test as historical: original Classic assertions in mixed files remain public. The separate historical job runs every listed test against its genuine isolated 169-room fixture, on the same stamped build, and reports its actual exit status. None of the scopes clears a failure, retries it until green or relaxes a gameplay assertion. The preflight mechanically checks that the union is exhaustive and the intersection empty, including the known three public scenarios inside otherwise mixed browser files.

The immutable intermediate Classic has known route diagnostics; do not call their red result a defect in either playable map or claim they pass. The public PR check and Pages publication require all active modes, world validation, inventory, static checks and the exact artifact to pass. Historical diagnostics still run and keep their actual, separately visible success or failure; their failures do not block the published games. GitHub may show an overall red workflow when a historical job fails even if the dedicated public check and deployment passed. New tests default to the public suite unless separately reviewed. Both groups are reproducible locally:

```sh
node --import tsx tools/release-test-scope.ts native-inventory public
node --import tsx tools/release-test-scope.ts browser-inventory public
node --import tsx tools/release-test-scope.ts native public
node --import tsx tools/release-test-scope.ts native archive169
PREVIEW_DEV_URL=http://127.0.0.1:4193 node --import tsx tools/release-test-scope.ts browser public
node --import tsx tools/release-test-scope.ts browser archive169
```
