# Stories: Shared Views

Signed off: 2026-12-20

**6 stories, 39 criteria.** `PLAN.md`, the tests and the build log point at these ids, so they never change.

| Story | Criteria |
|---|---|
| [S1](#s1-find-a-view-in-settings) Find a view in Settings | 10 |
| [S2](#s2-fix-a-view-and-save-it) Fix a view and save it | 8 |
| [S3](#s3-create-rename-and-delete-view-files) Create, rename and delete view files | 9 |
| [S4](#s4-create-and-delete-folders) Create and delete folders | 5 |
| [S5](#s5-views-are-locked-in-production-mode) Views are locked in Production mode | 5 |
| [S6](#s6-only-settings-users-reach-views) Only Settings users reach Views | 2 |

## S1: Find a view in Settings

As a developer maintaining a client site, I want to find `Views/Shared` and the other view folders in Settings, so that I can get to the file I need to fix without logging in to the server.

- **AC1** Views sits under Templating\
  Given a site with `Views/Shared`, `Views/Components` and `Views/Partials`\
  When a Settings user opens Settings › Templating\
  Then a "Views" tree sits right after Partial Views

- **AC2** Folders at the root\
  Given that site\
  When the user expands Views\
  Then it lists `Components` and `Shared`, alphabetically, and not `Partials`

- **AC3** No root files\
  Given `Views/_ViewImports.cshtml` and a template `Views/Home.cshtml` exist\
  When the user expands Views\
  Then neither file is listed

- **AC4** Folder contents\
  Given `Views/Shared` holds `DisplayTemplates/`, `_Layout.cshtml`, `Error.cshtml` and `notes.txt`\
  When the user expands Shared\
  Then it lists `DisplayTemplates`, then `_Layout.cshtml` and `Error.cshtml`, and not `notes.txt`

- **AC5** Nothing to show\
  Given `Views` holds only `Partials` and root files\
  When the user looks at Views\
  Then it has no expand arrow

- **AC6** Translated labels\
  Given a backoffice user with Japanese as their language\
  When they open Settings › Templating and look at the actions on Views, a folder and a file\
  Then every label from the package shows text, not a raw key

- **AC7** Big folder\
  Given a folder with 500 `.cshtml` files\
  When the tree asks for its children\
  Then the API answers in under 200 ms

- **AC8** Nothing on the front end\
  Given the package is installed\
  When a visitor requests a front-end page\
  Then none of the package's code runs on that request

### When it goes wrong

- **AC9** A Partials path\
  Given `Views/Partials/nav.cshtml` exists\
  When `GET /shared-views/Partials%2Fnav.cshtml` or `GET /shared-views/Shared%2F..%2FPartials%2Fnav.cshtml` is called\
  Then each answers 404

- **AC10** A root file or a path outside Views\
  Given `Views/_ViewImports.cshtml` exists\
  When `GET /shared-views/_ViewImports.cshtml` or `GET /shared-views/Shared%2F..%2F..%2Fappsettings.json` is called\
  Then each answers 404

## S2: Fix a view and save it

As a developer maintaining a client site, I want to edit a shared view and save it from the backoffice, so that a quick fix goes live without a server login.

- **AC1** Open\
  Given `Views/Shared/_Layout.cshtml` exists\
  When the user clicks it in the tree\
  Then the editor shows its content, with the breadcrumb Views / Shared / _Layout.cshtml

- **AC2** Save\
  Given the file is open and the user changed a line\
  When they click Save\
  Then the "Saved" toast shows

- **AC3** Saved to disk\
  Given that save\
  When the file is read on the server\
  Then it holds the changed line

- **AC4** Live on the site\
  Given the site runs in `BackofficeDevelopment` mode with `Umbraco.Cms.DevelopmentMode.Backoffice`\
  When a visitor loads a page using `_Layout.cshtml` after the save\
  Then the page shows the change, with no restart

- **AC5** Audit entry\
  Given that save\
  When the audit log is read\
  Then it has an entry with the user and `Shared/_Layout.cshtml`

- **AC6** Query builder\
  Given a file is open with the cursor on line 3\
  When the user builds a query in Query builder and submits it\
  Then the snippet is inserted at line 3

### When it goes wrong

- **AC7** File gone meanwhile\
  Given a file is open, and someone deletes it on the server\
  When the user clicks Save\
  Then the CMS's error toast says "View not found"

- **AC8** Write to a Partials path\
  Given `Views/Partials/nav.cshtml` exists\
  When `PUT /shared-views/Shared%2F..%2FPartials%2Fnav.cshtml` is called\
  Then it answers 400 `NotAllowed`, and the file is unchanged

## S3: Create, rename and delete view files

As a developer maintaining a client site, I want to create, rename and delete view files under Views, so that a fix that needs a new or retired view doesn't need the server either.

- **AC1** New file\
  Given the Shared folder\
  When the user picks Create › New file, types `Footer` and saves\
  Then `Shared/Footer.cshtml` shows in the tree, and the editor sits at its URL

- **AC2** Rename\
  Given `Shared/Footer.cshtml` is open\
  When the user renames it to `SiteFooter`\
  Then the tree shows `SiteFooter.cshtml`, and the editor sits at its new URL

- **AC3** Delete\
  Given `Shared/SiteFooter.cshtml`\
  When the user picks Delete and confirms\
  Then it's gone from the tree

- **AC4** Audit entries\
  Given that create, rename and delete\
  When the audit log is read\
  Then it has one entry for each

### When it goes wrong

- **AC5** Name taken\
  Given `Shared/Footer.cshtml` exists\
  When the user creates `footer` in Shared\
  Then the error toast says a file with that name already exists

- **AC6** Nothing overwritten\
  Given that failed create\
  When `Shared/Footer.cshtml` is read\
  Then its content is unchanged

- **AC7** Wrong extension\
  Given the Shared folder\
  When `POST /shared-views` creates `notes.txt`\
  Then it answers 400 `InvalidFileExtension`

- **AC8** Invalid name\
  Given the Shared folder\
  When `POST /shared-views` creates `bad:name.cshtml`\
  Then it answers 400 `InvalidName`

- **AC9** A file at the root\
  Given the Views root\
  When `POST /shared-views` creates `_ViewStart.cshtml` with no parent\
  Then it answers 400 `NotAllowed`

## S4: Create and delete folders

As a developer maintaining a client site, I want to create and delete folders under Views, so that I can add a place for new views, like `Views/Components` for a view component.

- **AC1** Folder at the root\
  Given the Views root\
  When the user picks Create › Folder and names it `Components`\
  Then `Components` shows under Views

- **AC2** Subfolder\
  Given the Shared folder\
  When the user creates the folder `EditorTemplates` in it\
  Then it shows under Shared

- **AC3** Delete an empty folder\
  Given the empty folder `Shared/EditorTemplates`\
  When the user picks Delete folder and confirms\
  Then it's gone from the tree

### When it goes wrong

- **AC4** Folder not empty\
  Given `Shared` holds `_Layout.cshtml`\
  When `DELETE /shared-views/folder/Shared` is called\
  Then it answers 400 `NotEmpty`, and `Shared` is still there

- **AC5** A root Partials folder\
  Given the Views root\
  When `POST /shared-views/folder` creates `partials`\
  Then it answers 400 `NotAllowed`

## S5: Views are locked in Production mode

As a developer looking at a site in Production mode, I want Views locked the same way Partial Views are, so that nobody saves a change the site won't compile.

- **AC1** No actions\
  Given `Umbraco:CMS:Runtime:Mode` is `Production`\
  When the user looks at the actions on Views, a folder and a file\
  Then none offers Create, Rename or Delete

- **AC2** Read-only editor\
  Given Production mode\
  When the user opens `Shared/_Layout.cshtml`\
  Then the code editor is read-only and there's no Save button

- **AC3** Production mode tag\
  Given that open file\
  When the user clicks the "Production mode" tag in the footer\
  Then the CMS's explanation opens

- **AC4** Reads still work\
  Given Production mode\
  When `GET /shared-views/Shared%2F_Layout.cshtml` is called\
  Then it answers 200 with the content

### When it goes wrong

- **AC5** Writes refused\
  Given Production mode\
  When the file update, create, rename, delete, folder create and folder delete endpoints are each called\
  Then each answers 400 `NotAllowedInProductionMode`

## S6: Only Settings users reach Views

As the site's admin, I want only users with the Settings section to reach Views, so that a Content-only editor can't run code on the server.

### When it goes wrong

- **AC1** Content-only user\
  Given a user whose groups have Content but not Settings\
  When they call `GET /shared-views/tree/root` with their backoffice token\
  Then it answers 403

- **AC2** Not logged in\
  Given no backoffice login\
  When `GET /shared-views/tree/root` is called\
  Then it answers 401

## Coverage

Every *Done when* line in the brief, and every rule and target in the spec, with the criterion that proves it.

| From | Line | Proved by |
|---|---|---|
| Brief | Finds Views/Shared, subfolders, other uncovered folders in Settings | S1 AC1, AC2, AC4 |
| Brief | Open, edit, save, live site uses it | S2 AC1, AC2, AC4 |
| Brief | Create, rename, delete files | S3 AC1, AC2, AC3 |
| Brief | A user who can't edit Partial Views can't see or edit these | S6 AC1 |
| Brief | Read-only in Production mode | S5 AC1, AC2 |
| Spec | R1 Settings section only, else 401/403 | S6 AC1, AC2 |
| Spec | R2 Only inside a non-Partials folder, `.` and `..` refused, root files never | S1 AC3, AC9, AC10; S2 AC8; S3 AC9; S4 AC5 |
| Spec | R3 `.cshtml` only, extension added | S1 AC4; S3 AC1, AC7 |
| Spec | R4 Existing name refused, nothing overwritten | S3 AC5, AC6 |
| Spec | R5 Writes refused in Production mode, reads work | S5 AC4, AC5 |
| Spec | R6 Non-empty folder delete refused | S4 AC4 |
| Spec | R7 Audit entry per file change | S2 AC5; S3 AC4 |
| Spec | R8 Folders at the root, no files | S4 AC1; S3 AC9 |
| Spec | Target: tree under 200 ms for 500 files | S1 AC7 |
| Spec | Target: nothing on the public site | S1 AC8 |
| Spec | Target: no new controls, every string in en.ts and ja.ts | S1 AC6 |
| Spec | Usage: nothing to show, Query builder, Save failure, invalid name | S1 AC5; S2 AC6, AC7; S3 AC8 |
