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
