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
