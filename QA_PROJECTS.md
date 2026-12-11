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

## Increment 2: local functional QA

- Inventories of local folders (including already-cloned Git projects) and ZIP central-directory metadata are computed in the browser. No source content is sent or executed. The ZIP reader supports bounded ordinary UTF-8 ZIP only. A Git URL registration does not fetch or clone.
- Three modes for the same fixed Shop50 suite: manual (before each non-cleanup phase), assisted (before tests), automatic (no interim confirmation). Waiting expires after five minutes. Cleanup is never gated. No project/model-selected commands.
- Independent local-model benchmark: four fixed fictional tasks using two specified Qwen models via Ollama at port 11434. Exact-answer score, actual response token counters, duration, and per-question results; unmeasured on transport/schema errors. No tools, project source or model-directed execution. Model results are session-only.
- Live CPU/RAM/UI RSS and GPU/VRAM when NVIDIA-SMI is available. These are host observations, distinct from the explicitly historical resource charts.
- Existing Project Brain report viewer remains pinned and read-only; this increment does not implement a generalized semantic index.

Install on Windows from the UI directory with Node.js 24+, Docker Desktop started, and the pinned Shop50 checkout:

```powershell
powershell -NoProfile -File .\Install-QA.ps1
```

Open http://127.0.0.1:3001/qa. For the local-model benchmark, start Ollama separately and ensure the two listed models are already installed. No automatic download is performed. This launcher is only for the fixed functional QA workspace, not general-purpose SEC orchestration.

## Windows field verification — 2026-12-11

Observed on operator-provided screenshots for commit 0acf552: 17/17 automated tests, production build and localhost startup, Docker 29.9.3. The fixed Shop50 suite returned PASS 10/10 in 24.8 seconds and saved the journal with cleanup PASS. Host telemetry returned CPU/RAM/UI RSS and RTX 5060 VRAM. Both Qwen models completed all four educational questions; the previous evaluator marked decimal text "5.0" incorrect against "5", while the three other answers matched exactly.

R2 fixes that confirmed numeric scoring issue and distinguishes exact representation from correct numeric value. It also labels current and historical sections separately and presents current executor status plus the latest saved run on Overview. The old scores remain observations of the earlier build, not new measured scores. New tests replay the observed response. This QA checkpoint does not establish a general security result or full core integration.

## R2 acceptance checkpoint — operator screenshots, 2026-12-11

Tested code: `627c508fe9e783bb3f1b2841ef4f62e86cd9c30c` (SEC-QA-Next-R2.zip).
Archive SHA-256: `c7728a8430d5a4ff2c384b76479dfcff249177dd6e9487b1b63a3b09192058ee`.

- R2 development checks: 19/19 automated tests and production build PASS. The operator screenshots demonstrate R2 running on Windows; the R2 installation transcript was not supplied.
- Persistence after update/restart: the previous automatic run (10/10, 24.8 s, cleanup PASS) is present in the local journal.
- Corrected Qwen3 4B evaluation: COMPLETE, 4/4 measured, 4/4 correct, exact representation 3/4. The observed answer "5.0" is accepted as correct in a different representation. Qwen2.5 Coder was measured in the prior version, not repeated in R2.
- Assisted selection: final UI shows the confirmation-before-tests mode, PASS 10/10, 123.6 s wall time, all five phases PASS, cleanup PASS, journal SAVED. Screenshot does not independently record the confirmation click or isolated time spent waiting.
- No new defects evident in the supplied screenshots. Live resources had been demonstrated in the previous version.

Disposition: accept the fixed functional QA UI checkpoint for the observed scenarios. Not a qualification of arbitrary imported targets, an autonomous agent workflow, semantic indexing for arbitrary projects, or overall application security. Manual gate/stop unit and HTTP tests passed during development; a complete manual-mode Docker run on the Windows host was not evidenced. Folder/ZIP inventory and full core integration have not been independently field-qualified.

## R3 — Project Brain integration

The integrated launcher uses the exact verified SEC checkout `707c64d0ab67ce0e815b9235482ae13e20dff12b` and the pinned Shop50 commit. It builds a fresh offline Project Brain snapshot (no model, Docker execution, or agent dispatch), runs the core's existing `project_brain.viewer --check`, then starts the same QA UI with the aggregate metadata export. The UI shows the checked-at-startup status, snapshot identifiers, counts, and component grouping on Overview and Project Brain. A normal QA-only launch explicitly reports the core not connected. Historical benchmark and functional data stay separate.

Windows, from the extracted UI directory:

```powershell
powershell -NoProfile -File .\Start-IntegratedQA.ps1 -Install -Port 3002
```

Defaults match the earlier verified Windows setup: SEC viewer worktree at `C:\Sec 3\Sec-project-brain-readonly-viewer`, Python at `C:\Sec 3\Sec\.venv\Scripts\python.exe`, and Shop50 at `$env:USERPROFILE\shop50-stage-2.1`. Override with `-CoreRoot`, `-Python`, or `-Shop50` if needed. The launcher rejects wrong commits and tracked changes in the core. Fresh artifacts are retained under `%LOCALAPPDATA%\SEC-QA\brain-runs`. Start Docker Desktop for functional QA; Ollama is only needed for the separate fixed educational evaluation.

Development verification: actual core CLI offline build from the pinned Shop50 Git object, viewer check (72 files, 49 indexed, 23 excluded, 6 groups, 0 parse errors), 7/7 core viewer tests, 22/22 UI tests and production build, GET bridge smoke with actual viewer export, and POST rejected. Windows integrated launcher remains to be field-tested. This bridge does not dispatch the general-purpose core agent workflow or expose source files. The check is local consistency, not a signature or runtime qualification.

## R3 Windows acceptance — 2026-12-11

Operator supplied the terminal transcript and a screenshot of the new Project Brain screen for archive R3 at code commit `6bea38b1039a666d4e462e9f82b96cccfc9e141d`. The archive passed its SHA-256 check; dependency installation completed (peer warnings), all 22 UI tests passed, and the production build succeeded. The fresh core run reported BRAIN_READY, NOT_PERFORMED, zero model calls, 72 discovered files, 49 indexed, 23 excluded (16 sensitive/generated paths, 7 unsupported formats), 6 component groups, 0 parse errors, and partial indexing. The pinned Shop50 commit and snapshot matched, the viewer printed PROJECT BRAIN VERIFIED: 49/72, and the UI started locally on port 3002. The screenshot shows the six groups and checked-at-startup status at 19:57:17. Fresh run directory basename: `8e0c6fe796cf47a0aa80db6770aa23fb`.

Disposition: R3 integrated documentation startup and presentation accepted on Windows. The earlier R2 functional and independent model QA evidence remains valid for those tested scenarios; neither a fresh R3 Docker run nor an R3 model benchmark was evidenced by this transcript. Full agent orchestration, runtime/security evaluation, and arbitrary-target qualification are outside the verified scope. No need to reinstall this checkpoint.

## R4 — рабочий QA-прогон

В разделе «Рабочий QA-прогон» собраны три независимых этапа: проверенный при запуске снимок из ядра SEC, четыре фиксированных учебных задания локальной модели и десять обычных функциональных проверок закреплённого Shop50. Оператор запускает оценки и тесты отдельно. Модель не управляет тестами.
 
Журнал оценок сохраняется рядом с существующим журналом функциональных тестов (до 100 записей). Незавершённое измерение отличается от неправильного ответа. Экспорт JSON сохраняет текущие наблюдения трёх источников с отметкой времени; это не единый результат выполнения и не оценка безопасности.

R3 подтверждена на Windows (22/22 теста и сборка, 49/72 файлов). R4: 23/23 автоматических теста и production build в среде разработки. Windows acceptance подтверждена журналом и SEC-QA-evidence.json от 11.12.2026: 23/23 теста, сборка, запуск на 3002, Project Brain 49/72 (0 ошибок разбора), четыре независимых задания Qwen3 4B — 4/4 по смыслу, 3/4 точная форма, 231 входной и 31 выходной токен, 499 мс. Функциональный прогон 10/10 за 23,496 с, все пять этапов и очистка PASS. Оба журнала SAVED. Коммит UI 9dd0c3d, опубликованная ветка feature/qa-projects-journal. Это наблюдения отдельных проверок, не общий вывод о безопасности.


## R5 — история и сопоставление измерений

- Новый раздел «История и сравнение»: фильтр функциональных прогонов, раскрытие этапов, выбор двух записей, просмотр оценок моделей и сравнение счётчиков.
- Длительность активных этапов измеряется монотонным таймером, без ожидания подтверждения; итоговое время включает ожидание. Коды ошибок ограничены фиксированным набором без сырого вывода команд.
- Старые записи не мигрируют и не получают вымышленные длительности. Обе истории продолжают использовать прежний локальный workspace.json.
- Сравнение времени функциональных прогонов возможно только при одинаковом режиме и подтверждённых 10/10 с успешной очисткой. Сравнение моделей относится только к четырём фиксированным заданиям; прогрев Ollama влияет на задержку.
- Запуск проверок и их набор не менялись. Телеметрия Next.js отключена в сценариях установки и запуска.
