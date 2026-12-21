# Decision log: Shared Views

## 2026-12-20: Build a package instead of using uTPro.Feature.FileManager

- **Decided by:** user
- **Why:** It's too broad: a general file manager with its own UI, reaching far more of the server than `Views`. We want only the `Views` folders Umbraco doesn't show, next to Templates and Partial Views and edited the same way.
- **Dropped:** uTPro.Feature.FileManager (Umbraco 16–18). Also UmbracoConfigEditorManager, which wasn't confirmed to reach `Views/Shared` or support 17.
- **Evidence:** `BRIEF.md` › Why build it

## 2026-12-20: Cover every Views folder Templates and Partial Views don't show, not just Shared

- **Decided by:** user
- **Why:** No reason given.
- **Dropped:** `Views/Shared` only. Also a per-site configurable folder list.
- **Evidence:** `BRIEF.md` › Done when, Assumptions

## 2026-12-20: Getting fixes back into git is out of scope

- **Decided by:** user
- **Why:** Developers already copy backoffice changes into the repo by hand, the same as for Templates today.
- **Dropped:** Any sync or warning that a fix hasn't been copied into git.
- **Evidence:** `BRIEF.md` › Out of scope

## 2026-12-20: Umbraco 17 and up only

- **Decided by:** user
- **Why:** The sites that need it run 17 or newer.
- **Dropped:** 13, which would need a second AngularJS UI. Also 16.
- **Evidence:** `BRIEF.md` › Out of scope

## 2026-12-20: Full file actions, not edit-only

- **Decided by:** user
- **Why:** No reason given. It matches what Partial Views already allows.
- **Dropped:** Edit existing files only, which would carry less risk on a live site. Also edit and create.
- **Evidence:** `BRIEF.md` › Done when

## 2026-12-20: Same access as Templates

- **Decided by:** user
- **Why:** Anyone who can edit Templates can already break the site, so Shared adds no new risk.
- **Dropped:** Admins only. Also a group configured per site.
- **Evidence:** `BRIEF.md` › Done when

## 2026-12-20: Read-only in Production runtime mode, like Templates

- **Decided by:** user
- **Why:** Sites that need edits already run in a mode that allows editing Templates.
- **Dropped:** Always editable, regardless of runtime mode.
- **Evidence:** `BRIEF.md` › Done when

## 2026-12-20: Access follows Partial Views (Settings section), not Templates

- **Decided by:** user
- **Why:** Editing a `.cshtml` file runs code on the server. Templates' policy also lets Content-only users in.
- **Dropped:** `TreeAccessTemplates` (Settings or Content).
- **Replaces:** 2026-12-20: Same access as Templates
- **Evidence:** `BackOfficeAuthPolicyBuilderExtensions.cs:102,107` at `release-17.9.0`

## 2026-12-20: Umbraco 17.3 and up, v17 only

- **Decided by:** user
- **Why:** 17.3 is where the CMS locks Partial Views in Production mode and adds `Umb.Condition.Server.IsProductionMode`. On 17.0–17.2 an action that lists that condition never shows, because the extension initializer waits for every condition alias.
- **Dropped:** 17.0+ with a server-only lock (buttons show in Production mode and Save fails). Also 17.9+ with the environment-permission API, and Umbraco 18.
- **Replaces:** 2026-12-20: Umbraco 17 and up only
- **Evidence:** `PartialViewService.cs` has no Production-mode check at `release-17.2.0` but has one at `release-17.3.0`. `base-extension-initializer.controller.ts:141` at `release-17.0.0`

## 2026-12-20: Folders only, no loose files at the Views root

- **Decided by:** user
- **Why:** No reason given.
- **Dropped:** Showing `_ViewImports.cshtml` and `_ViewStart.cshtml`.
- **Evidence:** `SPEC.md` R2

## 2026-12-20: The tree is called "Views", right after Partial Views

- **Decided by:** user
- **Why:** It's short and matches the folder on disk.
- **Dropped:** "Other Views", "Shared Views".
- **Evidence:** `mockups/file-editor.png`

## 2026-12-20: The editor has the Query builder but not the Insert menu

- **Decided by:** user
- **Why:** The user wants the Partial View editor reused as is. The Query builder modal is exported (`UMB_TEMPLATE_QUERY_BUILDER_MODAL`, `@umbraco-cms/backoffice/template`). The Insert menu isn't.
- **Dropped:** Loading the Partial View editor view to get the Insert menu defined (relies on CMS internals). Also copying the Insert menu into the package.
- **Evidence:** `templating/local-components/insert-menu` is imported only by the Partial View and Template code editor views, at `release-17.9.0`

## 2026-12-20: The file service extends FileServiceOperationBase

- **Decided by:** agent
- **Why:** It's the public base `PartialViewService` uses, and it brings validation, notifications and audit entries. The CMS's repository and folder-service bases are internal, so the package writes those two.
- **Dropped:** A hand-written service directly on `IFileSystem`: less code, but no notifications or audit entries.
- **Evidence:** `src/Umbraco.Core/Services/FileServiceOperationBase.cs` at `release-17.3.0`

## 2026-12-20: One path rule (ViewPath), not a filtering IFileSystem decorator

- **Decided by:** agent
- **Why:** In 17.3 `FileSystemTreeServiceBase.GetDirectories`/`GetFiles` are virtual, so the tree can filter, and the services call the same rule. A decorator wraps about 20 members to hide one folder.
- **Dropped:** A decorator over `MvcViewsFileSystem`. It was needed on 17.0, where those methods aren't virtual.
- **Evidence:** `FileSystemTreeServiceBase.cs:71,76` at `release-17.3.0`

## 2026-12-20: The package checks Production mode in its own service

- **Decided by:** agent
- **Why:** `PartialViewService` does the same in 17.3. The environment-permission API only arrived in 17.9.
- **Dropped:** `IEnvironmentPermissionsConfigurator`, until the minimum version is 17.9.
- **Evidence:** `ProductionRuntimeModeEnvironmentPermissionsConfigurator.cs` exists at `release-17.9.0`, not at `release-17.3.0`

## 2026-12-20: Several client repositories, one per CMS action kind

- **Decided by:** agent
- **Why:** The CMS's `delete`, `renameServerFile`, `folder` and `folderDelete` kinds each take their own repository alias. Each generated-client call still sits in one data source.
- **Dropped:** The house rule of one repository per feature, for this package.
- **Evidence:** `templating/partial-views/` manifests at `release-17.9.0`

## 2026-12-20: Package ID Umbraco.Community.SharedViews, aliases SharedViews.*

- **Decided by:** user
- **Why:** Community naming, common on the Marketplace.
- **Dropped:** No alternative was named.
- **Evidence:** `ARCHITECTURE.md` › Decisions

## 2026-12-20: Copy the CMS's 15-line "Production mode" tag

- **Decided by:** user
- **Why:** It reads exactly like Partial Views, using the CMS's own localization keys. The CMS element isn't exported.
- **Dropped:** Hiding Save with no explanation.
- **Evidence:** `templating/local-components/production-mode-workspace-action` at `release-17.3.0`

## 2026-12-20: The Settings-only check is proven in T1, not in a task of its own

- **Decided by:** user
- **Why:** The policy is one attribute on the base controller T1 already builds, so its E2E checks ride along.
- **Dropped:** A separate access task. Also splitting T1 into a server task and a client task.
- **Evidence:** `PLAN.md` T1

## 2026-12-20: Folders (T5) wait for file actions (T4), and Production mode (T6) comes last

- **Decided by:** user
- **Why:** File create, rename and delete is what quick fixes use most. The Folder option hangs off T4's Create action. T6 locks every write, so all the writes have to exist first.
- **Dropped:** Folders before files.
- **Evidence:** `PLAN.md` T4–T6

## 2026-12-20: S1 AC6 (translated labels) moves from T1 to T4

- **Decided by:** agent
- **Why:** AC6's *When* opens the Views "..." menu, and that menu gets its first actions (Create, Rename, Delete) in T4. In T1 the test could only check half of it.
- **Dropped:** Adding the CMS's `reloadTreeItemChildren` action in T1 just to give Views a "..." menu, since `ARCHITECTURE.md` doesn't list it.
- **Evidence:** T1 review round 1, finding 3 (`src/SharedViews.E2E/tests/views-tree.spec.ts:58-92`)

## 2026-12-20: No `tree.store.ts`

- **Decided by:** user
- **Why:** The tree works without one: the data source and repository are enough for T1, and a store adds a file nothing reads.
- **Dropped:** A tree store.
- **Evidence:** T1 review round 1 (`src/SharedViews/Client/src/tree/`)

## 2026-12-20: Tree service double-checks every path against the file system

- **Decided by:** agent
- **Why:** `ViewPath` mirrors `PhysicalFileSystem.GetRelativePath` (a leading `Views` segment in any casing is stripped) and Windows' trailing dots and spaces. `ViewTreeService` also compares `GetFullPath` of the given path with `GetFullPath` of what `ViewPath` resolved, so a spelling the rule missed (a root path on Linux) is refused instead of opened.
- **Dropped:** Trusting the string rule alone. Also making `ViewTreeService` copy the base class's `MapViewModel`: it fixes `HasChildren` on the base's results instead.
- **Evidence:** T1 review round 2, findings 1, 5 and 6

## 2026-12-20: Resolve each tree path once through MvcViewsFileSystem

- **Decided by:** user
- **Replaces:** 2026-12-20: Tree service double-checks every path against the file system
- **Why:** Copying the file system's behaviour into `ViewPath` (the leading `Views` strip, Windows trailing dots and spaces) drifted from it: `Views./Shared/_Layout.cshtml` and `/Views/Views/...` passed as `Shared/...` while the file system opens a nested `Views/Views/...`, so `ancestors` and `siblings` echoed a made-up `Views` folder. `ViewTreeService` now calls `GetRelativePath(GetFullPath(path))` once, inside the typed catch, and anything that throws or leaves Views is not visible. `ViewPath` keeps only the rule on the resolved segments (no `Partials` first segment in any casing, no file at the root, `.cshtml` for files). The Views root has no segments left, so it has no ancestors or siblings (404).
- **Dropped:** `ViewPath.Resolve` and its trailing-dot trimming and `Views`-segment stripping, and the double `GetFullPath` comparison. The resolution cases moved from `ViewPathTests` to the E2E gate tests (`views-tree.spec.ts`).
- **Evidence:** T1 review round 2, findings 1 and 2; `PhysicalFileSystem.GetFullPath`, `GetRelativePath` at `release-17.3.0`

## 2026-12-20: Look paths up among real names instead of resolving them through the file system

- **Decided by:** user
- **Replaces:** 2026-12-20: Resolve each tree path once through MvcViewsFileSystem
- **Why:** Resolving a caller's string through `GetFullPath` and judging the result lost three rounds in a row: Windows has too many spellings of one folder (short names, trailing dots and spaces, `Partials::$INDEX_ALLOCATION` streams, `./C:/...`, `\\.\C:\...`, the site's own absolute path), and each fix let the next one through. Now `ViewPath.Parse` only splits a path on `/` and `\` and refuses empty names, `.`, `..`, names with `:` or another invalid file-name character, and `Partials` first. `ViewTreeService` walks from the Views root and matches each name against the child names the file system lists, so the file system only sees names it returned itself and only those are echoed. `.` and `..` are refused, not resolved: the backoffice never sends them. T2's file read and write build on the same walk.
- **Dropped:** `GetRelativePath(GetFullPath(path))` and its typed catch, and the rule on resolved paths (`IsAllowedFile`, `IsAllowedFolder`). A resolved `Views/Shared/x.cshtml` and `./x` spellings no longer show a file.
- **Evidence:** T1 review round 3 (`children?parentPath=Partials::$INDEX_ALLOCATION` listed Partials; `./C:/...` gave 500s; the site's absolute Views path answered 200 on `siblings`; `Shared/` made an empty-named folder); `src/SharedViews.E2E/tests/views-tree-paths.spec.ts`

## 2026-12-20: The tree never lists or walks a junction or symlink

- **Decided by:** user
- **Why:** The walk only uses names the file system lists, so a link someone made inside Views (`Views/LinkPartials` to Partials, or one to a folder outside Views) would be listed and walked like a real folder, and reach what the path rule hides. Any entry with `FileAttributes.ReparsePoint` is now left out of the listing the walk uses, so `Find`, `children`, `ancestors`, `siblings` and `HasChildren` agree.
- **Dropped:** Following links and checking where they lead.
- **Evidence:** T1 final review; `views-tree-paths.spec.ts` creates both junctions and asserts neither is listed or reachable

## 2026-12-20: The tree service maps children itself and reads each folder once

- **Decided by:** agent
- **Replaces:** the "Dropped" part of 2026-12-20: Tree service double-checks every path against the file system (not copying `MapViewModel`)
- **Why:** `children` for a folder with 500 subfolders took 1.7 s: `HasChildren` walked from the Views root per folder. Computing it from the listed path was still 280 to 590 ms, because the base class's `MapViewModel` makes two file system calls per folder before we correct it. `ViewTreeService` now maps the children page itself and lists a folder with one `DirectoryInfo` read, which also brings the attributes that hide links. Ancestors and siblings still use the base mapping and then correct `HasChildren`.
- **Dropped:** Listing through `IFileSystem` plus a stat per entry for links.
- **Evidence:** `S1 AC7: ... 500 subfolders in under 200 ms` (1.7 s before, 233 ms with a single read of `HasChildren`, under 200 ms with one read for listing too)

## 2026-12-20: No timing test for 500 subfolders

- **Decided by:** user
- **Replaces:** 2026-12-20: The tree service maps children itself and reads each folder once (its Evidence line `S1 AC7: ... 500 subfolders in under 200 ms`)
- **Why:** The spec promises under 200 ms only for 500 files (S1 AC7), and that test stays. The 500-subfolder test was never in the spec, so it is dropped and no document promises that timing. The faster mapping stays.
- **Dropped:** `views-tree.spec.ts` "the API answers for a folder of 500 subfolders in under 200 ms". The 1.7 s, 233 ms and 280 to 590 ms figures in the entry above are measurements, not a requirement.
- **Evidence:** `docs/plans/shared-views/SPEC.md:52`, `src/SharedViews.E2E/tests/views-tree.spec.ts`

## 2026-12-20: Siblings map the same listing as children

- **Decided by:** user
- **Replaces:** 2026-12-20: The tree service maps children itself and reads each folder once (the "Ancestors and siblings still use the base mapping" sentence, for siblings)
- **Why:** The siblings shortcut (base mapping, then correct `HasChildren`) was a second way to map. `GetSiblingsViewModels` now takes the same listing as `children`, finds the item, and maps only the requested window with `Map`. Its output is unchanged (checked against the previous build for Shared, a file and a folder inside Shared, and a Components entry, with `totalBefore` and `totalAfter`). Ancestors still use the base mapping and then correct `HasChildren`, because their paths carry a leading separator that gives top-level folders a root parent, which `Map` would not.
- **Dropped:** `WithFilteredHasChildren` on siblings.
- **Evidence:** `src/SharedViews/Services/ViewTreeService.cs`, `GetSiblingsViewModels`

## 2026-12-20: An unreadable or vanished folder lists as empty

- **Decided by:** agent
- **Why:** `Entries` threw on a folder the site can't read (`icacls /deny (RD)`) or one deleted between listing and counting its children, so `children` of its parent answered 500. `PhysicalFileSystem.GetDirectories` and `GetFiles` catch `UnauthorizedAccessException` and `DirectoryNotFoundException`, log and return nothing, so `Entries` does the same. One predicate, `IsChild`, now decides what a folder lists, for listing, the walk and `HasChildren`.
- **Dropped:** Letting the exception reach the controller.
- **Evidence:** `views-tree-paths.spec.ts` "a folder the site cannot read lists as empty" (500 before the fix); `PhysicalFileSystem.cs` at `release-17.3.0`

## 2026-12-20: A save to a file that isn't visible answers 404 "View not found"

- **Decided by:** user
- **Why:** Save on a file deleted or renamed meanwhile said "Not allowed", which misleads. Any well-formed path that isn't a visible file (missing, hidden by the path rule, or a link) now answers 404 `NotFound` on read and write, the same for all three, so a write reveals nothing about what is on disk. A path `ViewPath.Parse` refuses still answers 400 `NotAllowed`. `SPEC.md` R2 and R3 were reworded to match.
- **Dropped:** `NotAllowed` for every path that isn't writable, and rewording "Not allowed" to cover both cases.
- **Evidence:** `ViewFileService.cs` (`UpdateAsync`), `views-file.spec.ts` "S2 AC7", the R2 PUT loop in `views-file-paths.spec.ts`

## 2026-12-20: Each save writes two audit entries

- **Decided by:** user
- **Why:** `FileServiceOperationBase` writes its own audit entry with no comment, and its `AuditAsync` is private, so the path can't go on that entry. The service writes a second entry with the path after a successful save. Copying the base's update flow to write one entry was the other option.
- **Dropped:** Copying `HandleUpdateAsync` (~15 lines) to write a single entry.
- **Evidence:** `ViewFileService.cs`, `views-file.spec.ts` "S2 AC5"; `FileServiceOperationBase.cs` at `release-17.3.0`

## 2026-12-20: The package raises its own "Saved" and "View not found" toasts

- **Decided by:** agent
- **Why:** 17.3's detail workspace base shows no toast on save (`entity-detail-workspace-base.ts` `_update`), and `tryExecute` shows none for a 404, while the API interceptor replaces a 404's title with the status text. The workspace context raises "Saved" with the CMS's `speechBubbles_operationSavedHeader`, and the detail data source raises `sharedViewsNotifications_viewNotFound` on a 404 from the save. T4's rename and delete should share one helper for the 404 toast.
- **Evidence:** `workspace/workspace.context.ts`, `repository/detail.server.data-source.ts`

## 2026-12-20: The file endpoints have no `[MapToApiVersion]`

- **Decided by:** agent
- **Why:** With it, the `{*path}` catch-all outranked the tree controller's routes and `tree/root` answered "View not found". Without it the tree routes win. T4's rename and T5's folder routes sit beside the same catch-all and need the same rule.
- **Evidence:** `Controllers/ViewFileController.cs`, comment on the class; T1's tree tests

## 2026-12-20: The repository uses the walked path as is

- **Decided by:** agent
- **Why:** The CMS's `GetRelativePath` (also called by the public `FileSystemExtensions.CreateFolder`) strips a leading `Views` name, which is wrong when a real `Views/Views` folder exists. `ViewFileRepository` takes the relative path `ResolveFile` built from listed names, and `AddFolder` creates the folder itself. T5 must pass folder paths through the walk before calling it.
- **Dropped:** `FileSystemExtensions.CreateFolder`.
- **Evidence:** `Services/ViewFileRepository.cs`, `src/Umbraco.Core/IO/FileSystemExtensions.cs` at `release-17.3.0`

## 2026-12-20: Tree paths carry no leading separator

- **Decided by:** agent
- **Replaces:** 2026-12-20: Siblings map the same listing as children (its reason for keeping ancestors on the base mapping: the leading separator)
- **Why:** `Visible` prefixed a separator, so the base's `GetAncestorModels` emitted a nameless root item and the breadcrumb read "Views / / Shared". Without it, ancestors list only real names and top-level folders have `parent: null`, as in `children`. The client filter that hid the item is gone.
- **Evidence:** `ViewTreeService.cs` (`Visible`), the ancestors test in `views-tree-paths.spec.ts`, "S2 AC1"

## 2026-12-21: The Query builder button stays enabled until T6

- **Decided by:** agent
- **Why:** S5 (Production mode) is T6's job, and before T6 the editor and Save aren't locked either. T6's plan entry names only the editor's read-only state, so T6 must also disable the Query builder button the way the CMS does (`?disabled` when restricted), so no snippet goes into a read-only file.
- **Evidence:** `src/SharedViews/Client/src/workspace/workspace-editor.element.ts`; `partial-view-workspace-editor.element.js` in `@umbraco-cms/backoffice` 17.3.0

## 2026-12-21: Name and extension checks run before any existence check

- **Decided by:** agent
- **Why:** `Shared/notes.txt` exists on the demo site. Checking existence first answered `AlreadyExists` for S3 AC7's `notes.txt` and revealed a file the tree hides. Create and rename now check the name and extension first, so a refusal says nothing about what's on disk.
- **Evidence:** `src/SharedViews/Services/ViewFileService.cs:163` (`NameStatus`), `views-file-actions.spec.ts` "S3 AC7"

## 2026-12-21: Create sits on folders only, so the Views root has no "..." menu until T5

- **Decided by:** agent
- **Why:** SPEC R8 puts only Create › Folder on the Views root, and that is T5. The create action follows the CMS's Stylesheet manifests (`create` kind plus an `entityCreateOptionAction`), minus the root. With one create option, Create opens the editor directly, so "New file" isn't shown until T5 adds the Folder option.
- **Evidence:** `src/SharedViews/Client/src/entity-actions/manifests.ts`

## 2026-12-21: Audit comments name the path, and rename names both

- **Decided by:** agent
- **Why:** It extends "Each save writes two audit entries": the base still writes its comment-less entry, and the service adds one with the path (`old -> new` for a rename). S3 AC4 counts the entries with a path.
- **Evidence:** `src/SharedViews/Services/ViewFileService.cs`, `views-file-actions.spec.ts` "S3 AC4"

## 2026-12-21: S1 AC6 counts as proved by T4's test

- **Decided by:** user
- **Why:** The 2026-12-20 move to T4 assumed the Views "..." menu gets actions in T4, but the root's menu comes with T5. T4's test reads Shared's and `_Layout.cshtml`'s menus and the Japanese tree label, and can't fail on the new "New file" label. The user chose to count it as done in T4 rather than move it to T5.
- **Dropped:** Moving S1 AC6 back to T5, reading "新しいファイル" in the root's Create dialog.
- **Evidence:** `src/SharedViews.E2E/tests/views-labels.spec.ts`; T4 review

## 2026-12-21: The label test resets the demo user to `en-US`

- **Decided by:** user
- **Why:** The seeded Settings user has no language set, so `en-US` is its default. Remembering the original language (one line) was offered and left.
- **Dropped:** Restoring the user's original language.
- **Evidence:** `src/SharedViews.E2E/tests/views-labels.spec.ts:32`, `src/SharedViews.Web/Composers/DemoUsersComposer.cs`

## 2026-12-21: Bad-path lists run in full against one endpoint only

- **Decided by:** user
- **Why:** Every endpoint goes through T1's name-by-name walk, so running the ~95 bad paths against each one (789 Playwright cases by T4, from about 70 tests) retests the same walk over HTTP on every suite run. The full list runs against one endpoint; every other endpoint gets one or two cases from it, to prove it goes through the walk. T5 is built this way. A refactor right after T5, before T6, collapses T1–T4's repeated runs the same way (the user moved it up from the whole-feature review).
- **Dropped:** The full list against every endpoint (T2 and T4's pattern).
- **Evidence:** at commit 4d93c90, `src/SharedViews.E2E/tests/views-file-paths.spec.ts:25` and `views-tree-paths.spec.ts:20`; after the refactor, the one full run is `views-folder-paths.spec.ts:28-48`

## 2026-12-21: Folder statuses share the file status enum

- **Decided by:** agent
- **Why:** SPEC lists one set of statuses, so folders reuse `ViewFileOperationStatus` with a new `NotEmpty` instead of a folder enum. The CMS's `FolderServiceOperationBase` is internal, so `ViewFolderService` is hand-written with its checks, no scope and no audit, per ARCHITECTURE.
- **Evidence:** `src/SharedViews/Services/Interfaces/IViewFileService.cs`, `src/SharedViews/Services/ViewFolderService.cs`

## 2026-12-21: A folder holding only hidden files won't delete

- **Decided by:** agent
- **Why:** As in the CMS, delete answers `NotEmpty` when the folder holds anything, including `notes.txt` or a link the tree hides, so nothing is deleted from under it. The editor sees an empty-looking folder that won't delete. Likewise, creating a folder over a hidden name answers `AlreadyExists`.
- **Evidence:** `src/SharedViews/Services/ViewFolderService.cs:57-76`, T5 review

## 2026-12-21: `Partials` is refused only at the Views root

- **Decided by:** agent
- **Why:** R2 bars `Partials` as the first name only, so `Shared/Partials` can be created.
- **Evidence:** `src/SharedViews/Services/ViewFolderService.cs:20-54`, `views-folders.spec.ts` "S4 AC5"

## 2026-12-21: S1 AC6's test reads "新しいファイル" after all

- **Decided by:** user
- **Replaces:** 2026-12-21: S1 AC6 counts as proved by T4's test
- **Why:** Once T5 put "New file" in Shared's Create chooser, the user had the test read it in Japanese. The Views root never gets a "..." menu: with Create as its only action, CMS 17.3 renders a single button (`entity-actions-bundle.element.js` `#renderMore`), so the test checks that button's label and 0 menu entries.
- **Evidence:** `src/SharedViews.E2E/tests/views-labels.spec.ts`; T5 review rounds 2–3

## 2026-12-21: Each E2E run starts from a cleaned demo database

- **Decided by:** user
- **Why:** The suite intermittently hung: the server stopped answering for ~30 s. The cause is inferred, not captured: under load, `DatabaseServerMessenger.Sync()` waited minutes on SQLite's write lock (-348) while the database had grown to ~100 MB with ~20,000 test-login tokens and stale cache instructions, which come back after every run because Playwright kills the server. `clean-db.ts` empties tokens, authorizations, logins, cache instructions and `umbracoLastSynced` before the site starts (one cold boot per run), and resets the demo users to `en-US`. Users, `umbracoLog` and seeded views stay.
- **Dropped:** Logging in once per run (the single-use refresh token makes shared auth state stale). A fresh database per run (needs a template kept up to date). `TimeToRetainInstructions` in config (the cleanup already empties the table, and the CMS reads it under `Umbraco:CMS:Global`).
- **Evidence:** `src/SharedViews.E2E/clean-db.ts`, `playwright.config.ts` `webServer`; Umbraco log "No last synced Id found ... A cold boot will be triggered"; T5 review rounds 4–6

## 2026-12-21: The Production condition sits on Create, not on its options

- **Decided by:** agent
- **Why:** As in the CMS's Partial View manifests, `Umb.Condition.Server.IsProductionMode` (`match: false`) is on the Create action, not on the "New file" and "Folder" options, which are only reachable through Create.
- **Evidence:** `src/SharedViews/Client/src/entity-actions/manifests.ts`; T6 review against `release-17.3.0`

## 2026-12-21: Production-mode tests run as a second Playwright config

- **Decided by:** agent
- **Why:** The Production site (`dotnet run -c Release` with `Umbraco__CMS__Runtime__Mode=Production` and the overrides Umbraco's Production validators require) can't run beside the Development site: they share the SQLite database and the port. `playwright.production.config.ts` spreads the base config, runs only `views-production.spec.ts` after the main suite, and still runs `clean-db.ts` first. `npm run test:production` runs it.
- **Dropped:** A second project in one config.
- **Evidence:** `src/SharedViews.E2E/playwright.production.config.ts`, `package.json` `test:production`

## 2026-12-21: The Views root has a single Create button, never a "..." menu

- **Decided by:** agent
- **Replaces:** 2026-12-21: Create sits on folders only, so the Views root has no "..." menu until T5
- **Why:** T5 gave the root Create › Folder, its only action, and CMS 17.3 renders a lone action as a button with no "..." menu (`entity-actions-bundle.element.js` `#renderMore`). The root never gets a menu; Partial Views' root has one only because it also has Reload.
- **Evidence:** `src/SharedViews/Client/src/entity-actions/manifests.ts`, `views-labels.spec.ts` (root: 0 menu entries), `views-folders.spec.ts` "R8"

## 2026-12-21: One name rule, so two odd file names change status

- **Decided by:** user
- **Why:** The whole-feature review merged the file and folder "one name" rules into `ViewPath.IsName`. A file name ending in a dot or space now answers `InvalidName` (was `InvalidFileExtension`), and a file named `Partials` answers `InvalidFileExtension` (was `InvalidName`). Both still answer 400 and write nothing. Only direct API calls see it: the backoffice appends `.cshtml` first. The CMS answers `InvalidFileExtension` for all three, so neither set matched it exactly. The labels are now pinned per name.
- **Dropped:** Keeping a separate file-name rule to restore the old labels.
- **Evidence:** `src/SharedViews/Helpers/ViewPath.cs` (`IsName`), `ViewFileService.cs` (`NameStatus`), `views-file-paths.spec.ts` `badNames`
