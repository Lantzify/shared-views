**Edit the views Umbraco doesn't show you, from the backoffice.** You get a Views tree next to Partial Views, so a one-line fix doesn't need a server login.

## What it does

Settings only lists Templates and Partial Views. Everything else under `Views`, like `Views/Shared`, stays on the server. Shared Views shows those folders too, and you edit the files the way you edit Partial Views.

## Features

- **Views tree.** Every folder under `~/Views` except `Partials`, with its `.cshtml` files, under Settings > Templating.
- **Code editor.** The same one Partial Views use, with the Query builder.
- **File actions.** Create, rename and delete files in any folder in the tree.
- **Folder actions.** Create folders and delete empty ones.
- **Audit log.** Every file create, save, rename and delete is logged with the user and the path.
- **Settings access only.** Users without the Settings section can't see or change anything, through the API either.
- **Read-only in Production mode.** You can open files but not change them, as with Partial Views.

## When a saved change goes live

A save writes the file to disk. The site shows it right away only with Razor runtime compilation, which needs the `Umbraco.Cms.DevelopmentMode.Backoffice` package and the `BackofficeDevelopment` runtime mode:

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

Without it, the site keeps serving the view compiled into the build, even after a restart. The change goes live when you build and deploy the site with it. Partial Views have the same limit.

Changes made here are not in your git repository. Copy them in by hand, or the next deploy overwrites them.
