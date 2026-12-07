# Homepage restore point V179

Source domain main: f8b040f8f300674eca35373cc7097b68981266b0
Previous owner bundle: cba43d2c32ff9cb64ef3309178e2e0275d37b88c
Snapshot: homepage_v179.html, the root that scripts/import_homepage_owner.py assembles from the prior pin (all seven hashes verified from raw.githubusercontent.com; its SHA-256 equals the assembled root recorded in V178 for cba43d2).
Prior owner pin retained in homepage_v179-owner.json.
Restore-point measurement workflow: https://github.com/Ventusltd/globalgrid2050/actions/runs/47717286992 (dispatched on f8b040f, before the pin edit).
Folder file count before change: 323 files.
Lines: 73; words: 4445; characters: 70573; bytes: 70589.
SHA-256: b98094ff131bd90420957c0477da14293efaeb959ca9bfd19486f2f7edec4616.
Intention: owner report, 6 December 2026: Grid Explorer's pylon animation has gone missing. 01 Grid Explorer (and its child Energy Transition Simulator) now launches https://globalgrid2050.com/energy-transition-simulator/202612062324/overlay.html, the same build as 202609282123 except that GridAtlas data comes from gridatlas.globalgrid2050.com (the old ventusltd.github.io/gridatlas address now 301-redirects there, and Safari refuses that redirect) and a failed line load is said on screen (globalgrid2050 PR #254). Release ets-202612062324 promoted with a reason; ets-202609282123 and every earlier release retained. The owner bundle's no-JS fallback was fully regenerated, which also brings its GridAtlas row up to the catalogue's operative release (202612040127). Every other section, link and release unchanged.
Owner bundle: b02484f818eb3e9d6b5494c274814b8236283a0e (homepage PR #63 merge on top of cba43d2). Seven files rehashed; two changed (index.html, data/homepage.json), five unchanged. Importer run against the new pin: all seven hashes verified; assembled root 73 lines, 71532 bytes, SHA-256 696d7c1e1cd8395131a3fec23eb6a3598c88b92075c283f9c2a5e2c4db269f13.
Rollback: restore homepage_v179-owner.json as catalogue/homepage-owner.json, deploy through the existing importer and Pages process, compare the root with homepage_v179.html. The overlay build itself rolls back with git revert -m 1 f8b040f8 (not needed to undo the pointer).
