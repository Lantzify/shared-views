# Spec: Shared Views

Signed off: 2026-12-20

## Usage

### Views tree and file editor
Opens from Settings › Templating › Views, right after Partial Views.

![Views tree and file editor mockup](./mockups/file-editor.png)

[Mockup source](./mockups/file-editor.html)

| When | The screen |
|---|---|
| Expanding Views | Lists every folder under `~/Views` except `Partials`, alphabetically. No files at the root. |
| Expanding a folder | Its subfolders, then its `.cshtml` files, alphabetically. |
| Views has nothing to show | Views has no expand arrow. It has a single Create button (Folder), not a "..." menu. |
| "..." on a folder | Create (New file, Folder), Delete folder (the server answers `NotEmpty` when anything is in it, as in R6). |
| "..." on a file, or the workspace "..." | Rename, Delete. Rename keeps you in the editor, at the new URL. |
| Create › New file | Opens the editor with an empty name and a blank file. Typing `Footer` saves as `Footer.cshtml`. |
| Query builder | Opens the CMS's Query builder. "Submit" inserts the snippet at the cursor. |
| Save | Saves, shows the "Saved" toast and keeps the cursor where it was. On failure: the CMS's error toast with the reason (for example "A file with that name already exists"). |
| Production mode | No Create, Rename, Delete or Save. The editor is read-only, and the footer shows the "Production mode" tag, which opens the CMS's explanation. |
| A user without the Settings section | Doesn't see Settings, so doesn't see Views. A direct API call gets 403. |

### Management API
Under `/umbraco/management/api/v1/shared-views/`, in its own OpenAPI document `shared-views`. A `{path}` is relative to `~/Views`, for example `Shared%2F_Layout.cshtml`.

| Endpoint | Does | Answers |
|---|---|---|
| `GET tree/root`, `tree/children?parentPath=`, `tree/ancestors?descendantPath=`, `tree/siblings?path=` | Tree items | 200 |
| `GET item?path=&path=` | Name and parent per path | 200, unknown paths left out |
| `GET {path}` | `{ path, name, parent, content }` | 200, 404 |
| `POST` `{ name, parent, content }` | Creates a file | 201 with `Location`, 400 |
| `PUT {path}` `{ content }` | Saves a file | 200, 400, 404 |
| `PUT {path}/rename` `{ name }` | Renames a file | 201 with the new `Location`, 400, 404 |
| `DELETE {path}` | Deletes a file | 200, 400, 404 |
| `GET folder/{path}` · `POST folder` `{ name, parent }` · `DELETE folder/{path}` | Folders | 200/201, 400, 404 |

A 400 carries the CMS's ProblemDetails with an operation status in `type`: `AlreadyExists`, `ParentNotFound`, `InvalidName`, `InvalidFileExtension`, `PathTooLong`, `NotAllowed`, `NotEmpty`, `NotAllowedInProductionMode`, `CancelledByNotification`.

## Rules
- **R1** Every endpoint needs a backoffice user with the Settings section (`TreeAccessPartialViews`). Anyone else gets 401 or 403.
- **R2** A path is a list of names, split on `/` and `\`, that is looked up one name at a time among the real entries under `~/Views`. It is refused when a name is empty (one leading and one trailing separator are fine), `.` or `..` (never resolved), or holds a character no file name may hold, `:` included, or when the first name is `Partials` in any casing. A name that is not a real entry of the folder so far (a missing item, a short name, a trailing dot, a leading `Views`, a drive or device path) is not visible either, and only the real names are ever used or echoed back. A file directly in `~/Views` (templates, `_ViewImports.cshtml`) is never allowed. Any well-formed path that isn't a visible file answers 404 on read and write, whether it is missing, hidden or a link, so nothing reveals what is on disk (an empty list for a folder's children, never a 500); a refused path answers 400 `NotAllowed` on write. A folder can't be created at the root with the name `Partials` (any casing).
- **R3** Only `.cshtml` files show and save. A name without an extension gets `.cshtml` added. Any other extension is 400 `InvalidFileExtension`, when creating or renaming; saving an existing non-`.cshtml` file is 404 under R2.
- **R4** Creating or renaming onto a name that exists (in any casing) is 400 `AlreadyExists`. Nothing is overwritten.
- **R5** With `Umbraco:CMS:Runtime:Mode` set to `Production`, every write (file create, update, rename, delete, folder create, delete) is 400 `NotAllowedInProductionMode`. Reads still work.
- **R6** Deleting a folder that isn't empty is 400 `NotEmpty`, as with Partial Views.
- **R7** Each file create, update, rename and delete adds an audit entry naming the user and the path.
- **R8** Folders can be created at the root of Views. Files can't (R2).

## Targets
- The tree's root and children answer in under 200 ms for a folder with 500 files, the same order as the Partial Views tree.
- No effect on the public site: nothing runs on a front-end request.
- Accessibility: no new controls. Every screen is built from the CMS's own tree, workspace, code editor and modals, and every new string is in `en.ts` and `ja.ts`.

## Tested through
- **Playwright E2E** (`SharedViews.E2E`) against the demo site `SharedViews.Web`, on Umbraco 17.3 and the newest 17. Covers the flows: open, edit and save `Shared/_Layout.cshtml`, create, rename and delete a file and a folder, Production mode, and a non-Settings user.
- **NUnit** (`SharedViews.Tests`) for `ViewPath.Parse` alone: R2's refused names, separators and Partials. It's pure logic, no file system. The E2E gate covers the walk.
