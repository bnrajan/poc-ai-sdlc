---
on:
  issues:
    types: [labeled]
    names: [ready-to-implement]
model-routing: false
engine:
  id: copilot
  model: gpt-4.1

safe-outputs:
  assign-to-agent:
    name: copilot
    custom-agent: implementer
    target: triggering
    required-labels: [ready-to-implement]

---

Check that `docs/plan-<issue-number>.md` for the triggering issue exists on
`main`. If it does not, do not assign the issue; report the missing plan.

If it exists, use the `assign_to_agent` safe-output exactly once to assign the
triggering issue to Copilot with the `implementer` custom agent. Do not
implement the issue in this workflow, edit files, or use `noop` instead of
assigning it.
