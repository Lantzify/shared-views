# Shared Views

Slug: `shared-views` · Written 2026-12-20 · Signed off: 2026-12-20

## Problem
We can edit Templates and Partial Views from the backoffice, but `Views/Shared` and the other folders under `Views` don't show up there. To fix something small in one of those views, we have to log in to the server (VPN, RDP, FTP), find the file and edit it by hand. Getting to the file takes far longer than the fix itself.

## Who has it
Our developers who maintain client sites, a few times a month across all sites. They have server access, so the cost is the detour, not being blocked. The fix would live in the backoffice, in the Settings section.

## Why it's worth solving
Every quick fix in a shared view costs a server login. That's slow for a one-line change and it happens regularly.

## Why build it
- **Umbraco itself:** Settings only shows Templates (`Views/` root) and Partial Views (`Views/Partials`). Nothing shows `Views/Shared` or other folders under `Views`.
- **[uTPro.Feature.FileManager](https://packages.nuget.org/packages/uTPro.Feature.FileManager):** a general file manager with its own UI, and it can reach much more of the server than `Views` (possibly the whole disk for admins). We only want the missing `Views` folders, next to Templates and Partial Views, edited the same way.
- **[UmbracoConfigEditorManager](https://www.nuget.org/packages/UmbracoConfigEditorManager):** edits config, CSS, JS and .cshtml. I couldn't confirm it reaches `Views/Shared` or supports 17.

## Done when
- A developer opens Settings on a 17+ site and finds `Views/Shared`, its subfolders and every other folder under `Views` that Templates and Partial Views don't already show.
- They can open a file there, edit it, save it, and the live site uses the change. No server login.
- They can create, rename and delete files there, the same way they can in Partial Views.
- A user who can't edit Templates can't see or edit these folders either.
- On a site in Production runtime mode, these files are read-only, just like Templates.

## Out of scope
- **Getting fixes back into git.** Developers copy the change into the repo by hand, the same as for Templates today. The next deploy overwrites any fix that wasn't copied.
- **Umbraco 13–16.** Only 17 and newer.
- **Files outside `Views`.** This is not a general file manager.

## Assumptions
- "All of Views" means the folders under `Views` that Templates and Partial Views don't already show. Files those two trees already cover don't appear twice.
- The name "Shared Views" stays, even though the scope now covers all of `Views`.

## Solutions mentioned
- A new package that shows the Shared folder together with Templates and Partial Views in Settings.
