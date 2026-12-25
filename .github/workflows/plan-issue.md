---
on:
  issues:
    types: [opened, labeled]
    names: [needs-plan]
model-routing: false
engine:
  id: copilot
  model: gpt-4.1

safe-outputs:
  create-pull-request:
    title-prefix: "Plan: "
    base-branch: main
    draft: true
    auto-close-issue: false
    if-no-changes: error

---

For the triggering issue, follow the Planner instructions in
`.github/agents/planner.agent.md` and inspect the relevant repository files.
Create the complete plan at `docs/plan-<issue-number>.md`. Do not implement
application changes or modify any other files.

Then call the `create_pull_request` safe-output tool exactly once to open a
pull request containing the plan file. Do not use `noop` as a substitute for
creating the pull request. If you cannot create the plan or request the PR,
report that as incomplete; do not claim the PR was created.
