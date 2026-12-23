# Architecture: Shared Views

Signed off: 2026-12-20

A copy of how Umbraco builds Partial Views, pointed at `~/Views` instead of `~/Views/Partials`, with one path rule that hides what Templates and Partial Views already own. Server-side it reuses the CMS's public file-system tree and file-service base classes. Client-side it reuses the backoffice's tree, workspace, entity-action kinds, code editor and Query builder. The why is in [BRIEF.md](./BRIEF.md).

All CMS references are at `release-17.3.0`, the minimum version, unless a line says otherwise.

## Decisions
- **NuGet ID `Umbraco.Community.SharedViews`, project `src/SharedViews`, aliases `SharedViews.*`, element tags `shared-views-*`.** Community naming, common on the Marketplace.
- **Only `.cshtml` files, not every file.** It's the same filter as the Partial Views tree (`PartialViewTreeService.FilterFile`), and those are the only files the editor is for.
- **A copy of the CMS's "Production mode" footer tag, not just a hidden Save.** The CMS element (`templating/local-components/production-mode-workspace-action`) isn't exported. The copy is about 15 lines and uses the CMS's own localization keys `template_productionMode` and `template_runtimeModeProduction`, so it reads exactly like Partial Views.
- **Copy the Partial Views shape, not a general file manager.** Users get the same tree, editor and actions they already know, and the brief rules out a general file manager.
- **Minimum Umbraco 17.3, not 17.0.** 17.3 is where the CMS starts locking Partial Views in Production mode and adds the client condition `Umb.Condition.Server.IsProductionMode`. On 17.0–17.2 that condition doesn't exist, so actions that list it would never show (`base-extension-initializer.controller.ts` waits for every condition alias).
- **Umbraco 17 only, not 18.** The user's call: start with v17. The package major tracks the Umbraco major.
- **Partial Views' policy (`TreeAccessPartialViews`, Settings section), not Templates' (Settings or Content).** Editing a `.cshtml` file runs code on the server. Content-only users shouldn't get that.
- **`FileSystems.MvcViewsFileSystem` (rooted at `~/Views`, used by Templates), not a new `PhysicalFileSystem`.** It is already registered. The package never passes it a caller's path: it only passes names the file system listed itself (see the next decision).
- **Paths are looked up, not opened: `ViewPath` splits a path into names and refuses the bad ones, and the service walks from `~/Views` matching each name against the real entries the file system lists.** It refuses empty, `.` and `..` names, names with a character no file name may hold (`:` included) and `Partials` as the first name. Only the real names found are used from then on and echoed back. Windows spellings of one folder (short names, trailing dots and spaces, `::$INDEX_ALLOCATION` streams, drive letters, UNC and device paths, a leading `Views`) are not real entry names, so none of them matches. The tree filters in `FileSystemTreeServiceBase.GetDirectories` and `GetFiles` (virtual in 17.3), not in an `IFileSystem` decorator, which would mean wrapping about 20 members to hide one folder.
- **Junctions and symlinks are not entries.** The listing the walk uses leaves out anything with `FileAttributes.ReparsePoint`, so a link to Partials or to a folder outside Views is neither listed nor walked.
- **The file service extends `FileServiceOperationBase`, not a hand-written service.** That's the base `PartialViewService` uses, and it's public. It brings name, extension and path-length checks, Saving/Saved/Deleting/Deleted notifications and audit entries for free. The repository and folder service under it are `internal` in the CMS, so the package writes its own.
- **The package checks Production mode itself in the service (`IOptions<RuntimeSettings>`), the way `PartialViewService` does in 17.3.** It doesn't use the environment-permission API, because that's new in 17.9.
- **Query builder only, no Insert menu.** `UMB_TEMPLATE_QUERY_BUILDER_MODAL` is exported from `@umbraco-cms/backoffice/template`. `umb-templating-insert-menu` isn't exported, and the user chose not to copy it.
- **The CMS's entity-action kinds (`delete`, `renameServerFile`, `folder`, `folderDelete`) need one repository each, so the client has several repositories, not one.** That breaks the house rule of one repository per feature. Each generated-client call still sits in exactly one data source.

## What changes

New repo, laid out the way the other packages are:

```text
src/SharedViews/
├── Composers/SharedViewsComposer.cs        new: registers services, repository, tree service, the "shared-views" OpenAPI document
├── Controllers/
│   ├── SharedViewsControllerBase.cs        new: route "shared-views", [MapToApi], TreeAccessPartialViews; extends FileSystemManagementControllerBase
│   ├── Tree/ViewTreeController.cs          new: root, children, ancestors, siblings; extends FileSystemTreeControllerBase
│   ├── ViewFileController.cs               new: get, create, update, delete, rename
│   ├── ViewFolderController.cs             new: get, create, delete
│   └── ViewItemController.cs               new: items by path, for names in delete/rename dialogs and breadcrumbs
├── Dtos/                                   new: request/response models extending the CMS's ViewModels/FileSystem/* bases
├── Models/ViewFile.cs                      new: extends Umbraco.Cms.Core.Models.File
├── Extensions/RuntimeSettingsExtensions.cs new: IsProduction() on IOptions<RuntimeSettings>
├── Helpers/ViewPath.cs                     new: splits a path into names and refuses the bad ones (see SPEC R2)
├── Notifications/                          new: ViewFileSaving/Saved/Deleting/DeletedNotification
├── Services/
│   ├── ViewTreeService.cs                  new: FileSystemTreeServiceBase over MvcViewsFileSystem, walks names against real entries, .cshtml only
│   ├── ViewFileService.cs                  new: FileServiceOperationBase + the same name walk + Production-mode check
│   ├── ViewFileRepository.cs               new: IFileRepository, IReadRepository, IWriteRepository, IFileWithFoldersRepository over MvcViewsFileSystem
│   ├── ViewFolderService.cs                new: create/delete folder, same checks as the CMS's PathFolderServiceBase
│   ├── ViewGuards.cs                       new: Resolve, which turns a path into the real path it names, or NotAllowed / NotFound
│   └── Interfaces/                         IViewTreeService (: IFileSystemTreeService), IViewFileService, IViewFolderService
└── Client/src/
    ├── api/                                generated by openapi-ts from the "shared-views" document, never edited by hand
    ├── entity.ts                           entity types: root, folder, file
    ├── tree/                               repository, data source, tree + treeItem (kind default), root workspace, folder/workspace/ (folder workspace),
    │                                       menuItem (kind tree, menus: Umb.Menu.Templating, right after Partial Views)
    ├── workspace/                          routable workspace, editor element (with the code editor), Save action,
    │                                       Production-mode tag action (copied, see Decisions)
    ├── entity-actions/                     create (file + folder option), delete, rename (UmbRenameServerFileRepositoryBase), folderDelete
    ├── repository/                         detail, item, folder repositories and their data sources
    └── lang/en.ts, lang/ja.ts              labels: tree name, create options, empty-folder text
```

- **Audit log:** every file create, update, rename and delete gets an entry through `FileServiceOperationBase`. Folder changes get none, as with Partial Views.
- **Notifications:** new `ViewFile*Notification` types. Nothing in the CMS listens to them, and they don't reach the CMS's Partial View webhooks or server events.
- **Views on the live site:** a saved file is recompiled through Razor runtime compilation. That's the same mechanism Partial Views rely on, so the package adds no cache to clear.

Not touched: the database (no tables, no migrations), the public site's request path, Examine, Deploy and uSync (they don't track these files), Templates and Partial Views' own files (`ViewPath` refuses them).

## Risks
- **Edits only take effect where Razor runtime compilation is on:** proven from source, not a spike. Umbraco turns it on only in `BackofficeDevelopment` mode with the `Umbraco.Cms.DevelopmentMode.Backoffice` package (`src/Umbraco.Cms.DevelopmentMode.Backoffice/DependencyInjection/UmbracoBuilderExtensions.cs`, `release-17.9.0`). Partial View edits have the same limit, so if quick fixes work there today, they work here. The README says so.
- **A package can subclass `FileSystemTreeControllerBase` and `FileServiceOperationBase`:** proven from source. Both are public abstract with protected constructors. The tree controller's abstract `FileSystem` property is `[Obsolete]` (removed in v19) and gets overridden with `null!`, as `PartialViewTreeControllerBase` does. That's fine for a v17-only package.
- **The Query builder works outside the Template and Partial View workspaces:** proven from source. `query-builder-modal.element.ts` consumes no workspace context. It calls the template query endpoints through its own repository, and those endpoints use `TreeAccessTemplates` (Settings or Content), which our Settings users already pass.
- **`../` and the other spellings of one folder (`Shared/../Partials/x.cshtml`, `Partials::$INDEX_ALLOCATION`, `C:/...`):** `ViewPath.Parse` refuses `.` and `..` and any name with `:` or another invalid file-name character, and the tree service only uses names it found among the real entries. So no spelling reaches the file system. The E2E gate runs the full list of spellings once, through POST folder's parent and file GET (`views-folder-paths.spec.ts`), and every other endpoint takes two cases (one the parser refuses, one only the walk hides); NUnit covers `Parse`.

No spikes. Everything else the design rests on is plain from the 17.3 source.

## Not now
- **Insert menu:** the CMS doesn't export it. Add it if a later 17.x does.
- **Umbraco 18:** a later major, on its own line.
- **Loose files at the `Views` root** (`_ViewImports.cshtml`, `_ViewStart.cshtml`): the user chose folders only.
- **Files other than `.cshtml`:** same filter as Partial Views.
- **The environment-permission API** (17.9+): the package's own check covers 17.3–17.9. Switch over once the minimum version allows it.
- **Getting fixes back into git, Deploy and uSync:** out of scope in the brief.
