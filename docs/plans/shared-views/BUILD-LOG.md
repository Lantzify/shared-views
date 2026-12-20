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
