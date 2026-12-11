# SEC: projects and functional journal (increment 1)

This is an additive change against UI-sec `5d9cfb7555f2a48bd81f1eee3dcf126ed4407656`.
The same QA source files were verified against the supplied integrated webui ZIP.
It does not change the SEC core or activate its general-purpose run routes.

## What is implemented

- QA → Projects and journal: metadata registration for local directory, HTTPS Git URL, ZIP path. Nothing is downloaded, extracted or executed on registration.
- Built-in Shop50 functional suite: existing fixed 10 tests of the pinned commit, existing Start/Stop and cleanup; terminal summaries now saved to the local journal.
- Local persistence: `SEC_QA_DATA_DIR/workspace.json` or `~/.sec-qa/workspace.json`. Limit: 100 projects, latest 200 summaries. A save failure is shown separately from the functional verdict.
- Historical sample data remains identified as historical, not a live verdict.

## Windows

From this UI directory: `npm.cmd ci`, `npm.cmd run test:qa`, `npm.cmd run build`.
Launch with `powershell -NoProfile -File .\Start-QA.ps1` (Shop50 must be at the control commit and Docker must be running).
Open http://127.0.0.1:3001/qa. Do not expose this service to the network.
The launcher starts only the functional QA interface, not the general-purpose core.

## Next acceptance scope

Maintain the current UI design and the pinned core baseline. Add read-only project inventory with explicit import review; validate source identity and show exclusions. Evaluate local models on fixed educational QA tasks (not arbitrary command generation or exploitation). Show role, task, actual token usage, resources, quality, and source evidence. Manual, assisted (operator approval), and automatic fixed functional suite modes must clearly show their scope. No fabricated live data. Preserve existing tests, local-only binding, explicit errors and cleanup. Validate the entire ordinary Shop50 workflow with real logs before calling integration complete.
