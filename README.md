# Shared Views

**Edit the views Umbraco doesn't show you, from the backoffice.**

Settings only lists Templates and Partial Views. Everything else under `Views`, like `Views/Shared`, needs a server login. Shared Views adds a Views tree next to Partial Views so a one-line fix doesn't.

## What it does

- Lists every folder under `~/Views` except `Partials`, with its `.cshtml` files.
- Opens a file in the same code editor Partial Views use.
- Creates files and folders (Create > New file, Create > Folder), renames and deletes files, and deletes empty folders. A folder that holds anything is refused, as in Partial Views.
- Saves to disk.
- Adds an audit log entry for every file create, save, rename and delete, with the user and the path.
- Only users with the Settings section get in. Everyone else is refused.
- In `Production` runtime mode, views are read-only, as Partial Views are: no Create, Rename, Delete or Save, and the API refuses writes. Open files show a "Production mode" tag.

Files directly in `~/Views` (templates, `_ViewImports.cshtml`) and everything in `Partials` stay with Templates and Partial Views.

## Install

Needs Umbraco 17.3 or a later 17.x.

```bash
dotnet add package Umbraco.Community.SharedViews
```

Restart the site. Open Settings > Templating > Views.

## Saved changes only go live with runtime compilation

A saved file is written to disk, but the site shows the change only where Razor runtime compilation is on. Umbraco turns it on only in the `BackofficeDevelopment` runtime mode with the `Umbraco.Cms.DevelopmentMode.Backoffice` package installed:

```json
{
  "Umbraco": {
    "CMS": {
      "Runtime": {
        "Mode": "BackofficeDevelopment"
      }
    }
  }
}
```

Anywhere else the new content is on disk, and the live site keeps serving the compiled view until the next restart or deploy. Partial Views have the same limit.

Changes made here are not in your git repository. Copy them in by hand, or the next deploy overwrites them.

## Tests

From `src/SharedViews.E2E`, a full run is `npm test` (the demo site in its normal mode) and then `npm run test:production` (the same site in Production mode). `dotnet test` runs the unit tests.
