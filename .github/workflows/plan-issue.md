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
  assign-to-agent:
    name: copilot
    custom-agent: planner
    target: triggering
    required-labels: [needs-plan]

---

Assign the triggering issue to Copilot using the Planner custom agent.
The Planner must create `docs/plan-<issue-number>.md` in a pull request.
Do not implement the issue or modify other files.
