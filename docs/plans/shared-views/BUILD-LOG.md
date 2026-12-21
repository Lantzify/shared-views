# Build log: Shared Views

Branched from `main` at `fab194bddd9138ee734a53a88cdb315528c17142`, the base the whole-feature review diffs from.

What each task built and how its review went, newest last. A task's commit has its id in the message (`git log --grep "T3 "`).

## T1: Settings › Templating › Views lists the folders and `.cshtml` files, for Settings users only

- **Built:** a Views tree under Settings › Templating, right after Partial Views, listing every Views folder but Partials and their `.cshtml` files, for users with Settings access. Paths are matched name by name against what the file system lists. Links (junctions, symlinks) are never listed, and an unreadable folder lists as empty.
- **Tests:** one or more per criterion, each failed first and passes now. 43 NUnit and 285 Playwright, plus about 95 path-bypass inputs in `views-tree-paths.spec.ts`.
  - `S1 AC1: Views sits right after Partial Views under Templating`
  - `S1 AC2: Views lists Components and Shared, not Partials`
  - `S1 AC3: Views lists no files from its root`
  - `S1 AC4: Shared lists DisplayTemplates, _Layout.cshtml and Error.cshtml, not notes.txt` and `S1 AC4: a folder with only non-cshtml files has no expand arrow`
  - `S1 AC5: Views has no expand arrow when it holds only Partials and root files`
  - `S1 AC7: the API answers for a folder of 500 files in under 200 ms`
  - `S1_AC8_the_composer_registers_nothing_that_runs_on_a_front_end_request` and `S1_AC8_the_package_has_no_middleware_filter_finder_or_notification_handler_and_only_routes_under_the_Management_API` (NUnit)
  - `S6 AC1: a Content-only user gets 403 from the tree root`
  - `S6 AC2: a request with no backoffice login gets 401 from the tree root`
- **Review:** PASS in round 9.
  - Rounds 1–3: path bypasses (a `Views/` prefix, trailing dots, `Partials::$INDEX_ALLOCATION`, `./C:/…`) and 500s, each fix opening the next.
  - Rethink: look names up among real entries instead of resolving paths. It held against every bypass since.
  - Round 5: async handlers slipped past the AC8 guard, an `O(n²)` expand-arrow check, junctions were listed, and a secret was in `appsettings.json`.
  - Round 6: an unreadable folder gave a 500.
  - Rounds 7–8: `siblings` gave 500s on negative windows, and didn't match the CMS at int overflow.
- **Shortcuts kept:** S1 AC7 times a single call, not a median.

## T2: Click a file, edit it, Save, and the live site shows the change

- **Built:** clicking a `.cshtml` file in the Views tree opens it in the CMS code editor with a Views / folder / file breadcrumb. Save writes it to disk, shows "Saved", adds an audit entry with the user and path, and the front end shows the change without a restart. Every read and write goes through T1's name-by-name walk. `README.md` has install steps and the runtime-compilation limit.
- **Tests:** one or more per criterion, each failed first and passes now. 43 NUnit and 470 Playwright, plus T1's bypass inputs against `GET` and `PUT {path}`.
  - `S1 AC9: a Partials path answers 404, written plainly or with ..`
  - `S1 AC10: a root file and a path outside Views answer 404`
  - `S2 AC1: clicking _Layout.cshtml opens it in the editor with the breadcrumb Views / Shared / _Layout.cshtml`
  - `S2 AC2: Save on a changed file shows the Saved toast`
  - `S2 AC3: the saved line is on disk`
  - `S2 AC4: a front-end page using _Layout.cshtml shows the saved change with no restart`
  - `S2 AC5: the audit log has an entry with the user and Shared/_Layout.cshtml` (as a Settings user who isn't the super user)
  - `S2 AC7: Save on a file deleted meanwhile shows the CMS error toast` (it asserts "View not found")
  - `S2 AC8: a write to a Partials path through .. answers 400 NotAllowed and leaves the file unchanged`
- **Review:** PASS in round 5.
  - Round 1: the "Saved" toast showed its raw key; "Not allowed" when the file was gone; tests passed with no endpoint; an empty breadcrumb item; README said "17.3 or newer".
  - Round 2: duplicated demo-user seeding; the toast key was in the labels section.
  - Round 3: the merged seeder kept the old name.
  - Round 4: S2 AC4 was flaky (a 5 s wait for a recompile).
- **Shortcuts kept:** `create` and `delete` in the detail data source throw until T4 adds them.
- **Edge cases left as they are (user):** a `+` in a file name (it lists but won't open, as in Partial Views); a UTF-8 BOM added on save (as in Partial Views); hard links on the server; Windows-hidden files still list; the path tests assume Windows.

## T3: The Query builder button inserts a snippet at the cursor

- **Built:** a Query builder button in the code editor's box header, copied from the CMS's Partial View editor (same markup, icon and `template_queryBuilder` label). It opens the CMS's query builder modal and inserts the snippet at the cursor. Cancelling inserts nothing.
- **Tests:** one per criterion, failed first and passes now. 43 NUnit and 471 Playwright.
  - `S2 AC6: the query builder snippet lands at the cursor on line 3`
- **Review:** PASS in round 1.
- **Shortcuts kept:** `getQuerySnippet` is copied from the CMS, which doesn't export it (`workspace-editor.element.ts:11-12`). If the CMS changes its snippet, ours won't follow.
- **Edge cases left as they are (user):** Japanese users see "Query builder" in English, as in the CMS's Partial View editor (the CMS's `ja` has no `template_queryBuilder`).
- **Nits:** the S2 AC6 test submits the modal's default query and checks only part of the snippet (`views-file.spec.ts:153-164`). Reading the query the modal shows and checking line 5 is exactly that would tie the check to what was built.

## T4: Create, rename and delete files from the tree and the editor

- **Built:** Create › New file on folders, Rename and Delete on files, from the tree and the editor, copied from the CMS's Partial View and Stylesheet actions. `POST`, `PUT {path}/rename`, `DELETE {path}` and `GET item` on the API. Every path goes through T1's name-by-name walk, and a rename stays in its own folder. Each action adds an audit entry with the user and the path. Save, rename and delete share one "View not found" toast. New label `sharedViewsLabels_newFile` in `en.ts` and `ja.ts`.
- **Tests:** one or more per criterion, each failed first and passes now. 43 NUnit and 789 Playwright, plus T1's bypass inputs and 23 bad names against `POST`, rename and `DELETE`.
  - `S1 AC6: a Japanese user sees translated labels, not raw keys ...`
  - `S3 AC1: Create › New file ... saves Shared/Footer.cshtml, shows it in the tree and opens it at its URL` and `S3 AC1: POST answers 201 with a Location ...`
  - `S3 AC2: renaming the open Footer to SiteFooter ...` and `S3 AC2: PUT rename answers 201 with the new Location ...`
  - `S3 AC3: Delete on SiteFooter ...` and `S3 AC3: DELETE answers 200 ...`
  - `S3 AC4: create, rename and delete each add one audit entry with the user and the path`
  - `S3 AC5` to `S3 AC9`, `R2: GET item ...`, and `R3`/`R4` for rename (`views-file-actions.spec.ts`)
- **Review:** PASS in round 1.
- **Shortcuts kept:**
  - S1 AC6's test can't see "New file", which shows only once T5 adds a second create option (user: count it as done in T4).
  - S3 AC4 reads `umbracoLog` from the demo SQLite file, as T2's AC5 does; there is no audit endpoint for files.
  - `views-labels.spec.ts` restores the language from a fresh browser context, working around an intermittent hang of unknown cause (10 of 10 runs stable).
  - `umbraco-package.json` `version` not bumped: bump it before a release.
- **Edge cases left as they are (user):** Windows device names (`CON.cshtml`, `NUL.cshtml`, `COM1.cshtml`) are accepted, as in Partial Views; on older Windows servers they misbehave. The label test resets the demo user to `en-US`, not its earlier language.
- **Nits:**
  - `ViewFileService.cs:111`, `:137`: the `: string.Empty` branches are dead.
  - `ViewFileService.cs:152-156`: `DeleteFileAsync` repeats `AuditPathAsync`; update, rename and delete repeat the same Parse→`NotAllowed`, `ResolveFile`→`NotFound` guard.
  - `ViewFileRepository.cs:49`: a case-sensitive `!=` where the CMS uses `InvariantEquals` and `ResetOriginalPath`; safe only while the service refuses case-only renames. The comment at `:48` repeats the code.
  - `detail.server.data-source.ts:50`, `rename.server.data-source.ts:42`: comments explaining code the CMS has without comments.
  - `views-labels.spec.ts:16-27`: `actionLabels` repeats `helpers.ts:241` `clickTreeAction`.
  - `README.md` "What it does" doesn't mention create, rename and delete.

## T5: Create folders (the root included) and delete empty ones

- **Built:** Create › Folder on the Views root (a single Create button, since it's the root's only action) and beside New file on folders, and Delete folder on empty folders, copied from the CMS's Partial View and Stylesheet folder code. `GET`, `POST` and `DELETE folder` on the API, with the parent walked name by name before `AddFolder`. A non-empty folder answers `NotEmpty`; `Partials` is refused at the root in any casing. Test setup: `clean-db.ts` empties the demo database's tokens, logins and cache instructions before each E2E run.
- **Tests:** 8 written for S4, each failed first, plus S1 AC6 extended. 43 NUnit; 68 Playwright tests written, run as 936 cases (85 bad paths × several endpoints from T1–T4, which the next refactor collapses).
  - `S4 AC1: Create › Folder on Views with the name Components shows Components under Views` and `S4 AC1: POST folder answers 201 with a Location for the new folder`
  - `R8: the Views root offers Create › Folder and no New file, and a folder offers both`
  - `S4 AC2: creating the folder EditorTemplates in Shared shows it under Shared`
  - `S4 AC3: Delete folder on the empty Shared/EditorTemplates, once confirmed, removes it from the tree` and `S4 AC3: DELETE folder answers 200 and removes the empty folder`
  - `S4 AC4: DELETE folder on Shared, which holds _Layout.cshtml, answers 400 NotEmpty and Shared stays`
  - `S4 AC5: creating partials, Partials and PARTIALS at the Views root answers 400 NotAllowed and creates nothing`
  - `S1 AC6` now also reads "新しいファイル" in Shared's Create chooser, and checks the root's single Create button for a translated label.
  - `views-folder-paths.spec.ts`: 85 bad paths × POST folder parent; 2 paths × GET and × DELETE (one, `Partials.`, only the walk can refuse); 23 bad names × 2 parents.
- **Review:** PASS in round 7.
  - Round 1: the DELETE folder cases couldn't catch a missing walk; three POST cases accepted any error; the labels test read with no wait.
  - Round 2: the labels test read the "..." menu page-wide before it rendered.
  - Round 3: S2 AC1 (T2) timed out waiting for the editor in the full suite.
  - Rethink (round 4): a 20 s editor wait; the full suite still hung. The server stopped answering, not Monaco.
  - Round 5: the user chose to fix the hang first. A one-off database trim; a retention setting at a path the CMS never reads.
  - Round 6: S2 AC6 (T3) read the editor without waiting; the database rebloats ~600 tokens a run. The user chose a clean-out before each run.
- **Shortcuts kept:** the folder create option uses a local type (the CMS doesn't export its own); `clean-db.ts` is skipped when there's no database and throws on a file without the schema; `version` not bumped (from T4).
- **Edge cases left as they are (user):** a 250+ character folder name or `NUL` answers 500, and `CON`/`COM1` create folders Explorer struggles to delete, as in Partial Views. A demo site reused between runs skips the clean-out; another process holding the database blocks the site start; each run cold-boots and rebuilds Examine a minute in.
- **For the cleanup refactor (user):** add a bad path that only the walk refuses on every OS (the `Partials.` DELETE case only bites on Windows), and make `clickTreeAction` (`helpers.ts:259`) wait instead of `count()`.
- **Nits:** `ViewFolderService.cs:18` (comment says the path reaches the repository; `GetFolderAsync` doesn't) and `:23`, `folder.server.data-source.ts:64-66` restate code; `ViewFolderController.cs:39,56-64` repeats `ViewFileController`'s `VirtualPath` and `Map`; `ViewFolderService.cs:82` `IsFolderName` is a second "one name" check beside `NameStatus`; the folder workspace sits in `workspace/`, not `tree/folder/workspace` as PLAN and the CMS have it; `folder.server.data-source.ts` `read()` drops `parentUnique`; `views-labels.spec.ts:63-65` repeats `clickTreeAction`; `clean-db.ts:4-5` comment explains the change, and `:6` builds its path with `new URL` where the repo uses `join(import.meta.dirname, …)`; `README.md` "What it does" doesn't mention create, rename, delete or folders.

## Refactor: bad-path lists run in full once

- **Built:** a tests-only refactor, per the user's decision, before T6. `ViewPath.Parse` and the name-by-name walk (`ViewTreeService.Find`) sit behind every endpoint, so the 85 bad paths run in full once, through POST folder parent, and each of those tests also file-GETs the path, which checks the walk's file step. Every other endpoint gets two cases: one `Parse` refuses (`Partials/nav.cshtml` or `Partials/blockgrid`) and one only the walk can hide (a junction `Views/LinkHidden` pointing outside Views). File names run 23 × POST and 2 × rename; folder names 23 at the root and 2 under Shared. The tree's junction test shares `createLink`, and both clear a link left by a stopped run. `clickTreeAction` waits for the item's button or menu before choosing. No product code changed.
- **Tests:** 68 Playwright tests written, now run as 226 cases (was 936): 85 paths × 1 endpoint, 2 cases × each of 11 other endpoints, 23 + 2 file names, 23 + 2 folder names, plus 44 single tests and small lists. 43 NUnit. Bite checks: with `ResolveFile` swapped for an existence check, the DELETE and rename walk-only cases failed; with the walk's file step unfiltered, 5 of the 85 failed (`Shared/notes.txt`, `Home.cshtml`, `_ViewImports.cshtml` and two spellings).
- **Review:** PASS in round 2.
  - Round 1: the one full run went through `ResolveFolder` only, so the walk's file step went unchecked.
- **Edge cases left as they are (user):** removing the test link fails off Windows (the suite is Windows-only already, and comments say "every OS"); a stopped run leaves a small temp folder under `tmpdir()`; a real folder named `LinkHidden` in Views stops the link tests with a clear error. Older and unchanged: refused file writes in `views-file-paths.spec.ts:129` and `views-file-actions.spec.ts:159-185` compare files only, so an empty folder left behind would go unseen.
- **Nits:** `helpers.ts:201` restates the signature; the "on every OS" comments.

## T6: Production mode locks Views the way it locks Partial Views

- **Built:** in Production mode, every write (file update, create, rename, delete; folder create and delete) answers 400 `NotAllowedInProductionMode` before any other check, as `PartialViewService` does; reads stay open. In the backoffice, Create, Rename, Delete, Delete folder and Save are hidden, the editor and name are read-only, the Query builder button is disabled, and the CMS's "Production mode" tag opens its explanation. `README.md` says what Production mode does. A second Playwright config runs the site in Production mode (`npm run test:production`).
- **Tests:** 6 written, each failed first except S5 AC4, a guard on reads; the reviewer also saw AC1–AC3 fail against the Development site. One test loops 6 write endpoints. Main suite unchanged at 226 cases; Production suite 6; 43 NUnit.
  - `S5 AC1: no Create, Rename or Delete on the "..." menus of Views, Shared and _Layout.cshtml`
  - `S5 AC2: editor read-only and no Save button` and `S5 AC2: Query builder button disabled`
  - `S5 AC3: clicking the tag opens the CMS explanation`
  - `S5 AC4: GET Shared/_Layout.cshtml answers 200`
  - `S5 AC5: the six write endpoints each answer 400 NotAllowedInProductionMode and change nothing`
- **Review:** PASS in round 1.
- **Shortcuts kept:** S5 AC1 checks only that no action shows, with no positive control (none within reach); the CMS tag is found by `umb-workspace-footer uui-tag`, since the CMS gives it no accessible name.
- **For the whole-feature review's first fix round (user):** `views-production.spec.ts:96` should clear a leftover `Shared/ProductionEmpty` from a stopped run; `:74` should wait for the footer tag before checking there's no Save button.
- **Nits:** `package.json:8`: a full run is `npm test` plus `npm run test:production`, and nothing says so; `IsProductionMode` is in both `ViewFileService.cs:40` and `ViewFolderService.cs:22`; the XML docs in `IViewFileService.cs:10-22` and `IViewFolderService` don't list `NotAllowedInProductionMode`; `entity-actions/manifests.ts:11` comment restates the code.

## Whole-feature review

- **Built:** a refactor and doc pass with no behaviour change except one the user approved. One path conversion (`ViewPath.Names`, `Slashes`, `Virtual`, `VirtualOf`), one name rule (`ViewPath.IsName`), one Production check (`Extensions/RuntimeSettingsExtensions.cs`), one resolve guard (`Services/ViewGuards.cs`, returning an Attempt), delete auditing through `AuditPathAsync`. The folder workspace moved to `tree/folder/workspace/`. `ARCHITECTURE.md`, `SPEC.md`, `STORIES.md` (S1 AC6, S5 AC1 wording), `PLAN.md` (T4, T6 wording), `README.md` (what it does, how to run all tests) and the XML docs match the code. Every task's logged nits applied, except where untrue. T6's two items: a leftover `Shared/ProductionEmpty` is cleared, and the "no Save" check waits for the footer.
- **Tests:** none new beyond one case: `['Partials', 'InvalidFileExtension']`, and every bad name now pins its exact status. S2 AC6 checks the `var selection = …;` lines against the query the modal showed. 68 Playwright tests written, run as 227 cases (85 bad paths × 1 endpoint, 2 cases × each of 11 other endpoints, 24 file names, 25 folder names, 51 single tests and small lists); Production suite 6; 43 NUnit.
- **Review:** PASS in round 5.
  - Round 1: path conversion written five times; Production check, resolve guard, audit and name rule repeated across services; stale docs.
  - Round 2: the Production extension method sat outside `SharedViews.Extensions`; name labels not pinned.
  - Round 3: the `Partials` label pinned by no test.
  - Round 4 (rethink): all rounds rechecked; full review passed.
- **Shortcuts kept:** S2 AC6 waits for the query block to contain `Umbraco.` (the CMS has no "query done" hook).
- **Edge cases left as they are (user):** a hand-made junction named like a `.cshtml` file makes creating that name answer 500 instead of `AlreadyExists`; a direct API create with `Footer` answers `InvalidFileExtension`, while SPEC R3's ".cshtml added" is the backoffice's doing.
- **Nits left:** `folder.server.data-source.ts:43-47` `read()` drops `parentUnique` (CMS sets it; nothing reads it); the path/name/parent shape built in `ViewFileController.cs:100-110`, `ViewFolderController.cs:56-65` and `ViewTreeService.cs:153-164`; `ViewTreeService.cs:31-32` repeats `Visible`'s check; `views-labels.spec.ts:18-33` repeats `clickTreeAction`'s hover; the folder editor's rename-guard message is English only (copied from the CMS, never shown in 17.3); S2 AC6 doesn't check the snippet's `<ul>`/foreach tail.
