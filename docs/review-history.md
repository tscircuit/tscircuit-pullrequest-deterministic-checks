# Review history behind each check

Recurring comments from ShiboSoftwareDev and seveibar on @0hmX's tscircuit PRs, 2026-11-17 → 2026-11-24 (51 comments, 16 PRs). Read this when a finding's intent is unclear, or when deciding whether a new comment deserves a check.

| Check | Reviewer comment (verbatim excerpt) | PRs |
|---|---|---|
| `tooling/bun-only` | "pnpm :(" | signal-integrity-pipeline#115 |
| `tooling/bun-test` | "it's not using bun test still?" | signal-integrity-pipeline#117 |
| `tooling/biome` | "you added custom formatting tools? we use biome and an established config in @tscircuit/plop" | signal-integrity-pipeline#125 |
| `tooling/ci` | "find tscircuit/plop which have our conventional ci files" / "so these tests will only run locally or what?" | signal-integrity-pipeline#143 |
| `handbook/map-string-key`, `handbook/two-parameter-rule`, `handbook/no-named-closures` | "It also carries forward a Map<string, …> and a three-parameter nested helper, both against handbook guidance." / "handbook violation" | signal-integrity-pipeline#125, #118, circuit-json-webgpu#116 |
| `handbook/file-size` | "some files are huge, are you following the tscircuit/handbook?" | signal-integrity-pipeline#119 |
| `circuit-json/use-cju` | "we use circuit-json-util for filtering circuit-json — `const db = cju(circuitJson); db.pcb_trace.list()`" | signal-integrity-pipeline#120 |
| `circuit-json/no-local-element-types` | "drop the pre-existing local pcb_hole override and use circuit-json directly" / "use the existing port and net ID types" | signal-integrity-pipeline#125, #116 |
| `imports/use-tscircuit-package` | "we import the tscircuit package, we stopped importing individual packages because they introduce technical debt and dependency conflicts" | signal-integrity-pipeline#115 |
| `deps/no-url-deps` | "we don't do this" / "don't do this" (on a GitHub-release .tgz dependency) | circuit-to-canvas#327, circuit-json-webgpu#116 |
| `deps/package-json-one-line` | Team rule, from the same "this adds noise" feedback: a PR changes at most one line of any existing `package.json` (a version bump counts as one); split other dependency changes into their own PRs | circuit-json-webgpu#116, circuit-to-canvas#327 |
| `deps/unneeded-bumps` | "why did you bump circuit-json when you don't need to update types for this PR? this adds noise" | circuit-json-webgpu#116 |
| `tests/must-run-in-ci` | "the models are not available as far as I can tell, this won't run on ci" | signal-integrity-pipeline#143, #117 |
| `comments/ai-artifacts`, `comments/density`, `pr/no-ai-review-paste` | "what's the purpose of these comments? you gotta write them manually, I don't want your AI review for your AI, you gotta validate what it's saying" / "these comments don't help unless you wrote them" | circuit-to-canvas#327, circuit-json-webgpu#116, signal-integrity-pipeline#117 |
| `pr/visual-evidence` | "you need to have the before/after snapshots here too, also put them in the pr body" / "put screenshots of before/after of relevant fixtures, also link to the relevant fixtures in the deployed preview" / "this PR handles geometry but there is no visualization" | pcb-viewer#1228, #1229, signal-integrity-pipeline#120 |
| `pr/renderer-order` | "this feature needs to be in circuit-to-canvas and circuit-to-svg first … we never start w/ webgpu because the snapshots aren't as readable" (Seve) | circuit-json-webgpu#114 |
| `pr/reference-comparison` | "you gotta have a reference from a working tool to compare to … put a side by side comparison to a real working reference" | pcb-viewer#1229, circuit-to-canvas#327, circuit-json-webgpu#116 |
| `pr/title-claims` | "this is not end to end like the title says" | signal-integrity-pipeline#143 |
| `tests/repro-as-tsx` | "this repro is really bad. There is no showing of the desired feature, just random shapes." | circuit-json-webgpu#114 |
| `schema/redeclared-shared-shape` | "why redefine point?" (Shibo) | [circuit-json#1051](https://github.com/tscircuit/circuit-json/pull/1051#discussion_r4686538651) |
| `schema/missing-measurement-unit` | "unit of skew?" (Seve) | [circuit-json#1051](https://github.com/tscircuit/circuit-json/pull/1051#discussion_r4687055859) |
| `core/no-new-inflator-components` | "do we really need a new component for this?" (Shibo) | [core#5888](https://github.com/tscircuit/core/pull/5888#discussion_r4691041588) |
| `handbook/review-undefined-signature` | "this should be required so you don't return undefined since it's not a route length" (Shibo) | [core#5888](https://github.com/tscircuit/core/pull/5888#discussion_r4691819133) |
| `docs/review-readme-change` | Seve asked the author to self-review and pointed to the README change. | [pcb-viewer#1234](https://github.com/tscircuit/pcb-viewer/pull/1234#pullrequestreview-6090744804) |
| `handbook/one-function-per-file` | User-requested blocking rule: keep top-level function implementations in separate files. It reports file-wide for changed source files, including body-only edits and private top-level helpers. | General |
| `correctness/possible-division-by-zero` | "this divides by distance without guarding against zero-length segments" (Shibo) | [pcb-viewer#1234](https://github.com/tscircuit/pcb-viewer/pull/1234#discussion_r4725626111) |
| `tests/keep-tests-shallow` | “keep testing shallow” (Seve): show the assertions directly instead of hiding them in a loop or helper. | [format-si-unit#35](https://github.com/tscircuit/format-si-unit/pull/35#pullrequestreview-6225492048) |
| `tests/one-scenario-per-test` | User-requested advisory warning: split independent literal input cases while keeping assertions about one outcome together. | General |
| `props/prefer-object-refinement` | Seve asked to keep the standard Zod object shape and use a refinement for cross-field validation. Props-only advisory: newly added exported inline object unions. | [props#1106](https://github.com/tscircuit/props/pull/1106#pullrequestreview-6223608050) |
| `pr/no-stacked-pr` | User-requested blocking rule for Props and Circuit JSON only. A PR may not target the head of another open PR in the same repository. Ordinary non-main bases without an open parent are not flagged. | General |

## Not automatable (judgment)

- Justify physics constants and selection rules: "Why are we introducing fixed edge-duration assumptions instead of deriving the appropriate values from the IBIS model … justify the 4/3 ramp conversion" (signal-integrity-pipeline#141, #117).
- Input vs output API semantics (Seve, tscircuit-autorouter#4162): "`nominalTraceWidth` means THE COMPUTED TRACE WIDTH when it's on an output … when it's on an input it means the DESIRED TRACE WIDTH". Never add input semantics to an output type that every autorouter must implement.
- Correctness edge cases a reviewer spotted by reading: duplicate-binding order, interpolating across missing samples, WeakMap identity caching, filters bypassed by a new draw path.

## Replay result

`--pr <ref> --at <original_commit_id>` over every comment above: 21/27 automatable comments caught. Misses: 3 where the PR body or title was edited after the review (the replay uses the current body), 2 reference-comparison judgment calls, 1 vague "these comments" remark.

## Division-by-zero warning scope

`correctness/possible-division-by-zero` is advisory. It looks at added division
or divisor lines in production JS/TS and catches zero literals, lengths and
collection sizes, common distance/magnitude calls, and local `const` aliases
of those expressions. Compute the divisor once and use an explicit nonzero
branch or early exit to show the guard. The rule does not prove that a divisor
is nonzero, infer what arbitrary functions return, or follow guards in callers
or other files.
