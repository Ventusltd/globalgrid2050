# Homepage restore point V180

Source domain main: f8b040f8 (with PR #255's branch fde6e620 beneath this change; this restore point follows homepage_v179, which PR #255 takes).
Previous owner bundle: b02484f818eb3e9d6b5494c274814b8236283a0e (PR #255's pin).
Snapshot: homepage_v180.html, the root that scripts/import_homepage_owner.py assembles from the prior pin b02484f (all seven hashes verified from raw.githubusercontent.com); it equals the assembled root PR #255 reports.
Prior owner pin retained in homepage_v180-owner.json.
Restore-point measurement workflow: https://github.com/Ventusltd/globalgrid2050/actions/runs/47717920153 (dispatched on main f8b040f8, before this edit; earlier run 47716335712 on bec6cdd6: success).
Folder file count before change: 326 files (with PR #255's three V179 files).
Lines: 73; words: 4490; characters: 71532; bytes: 71532.
SHA-256: 696d7c1e1cd8395131a3fec23eb6a3598c88b92075c283f9c2a5e2c4db269f13.
Intention: owner request in chat, 6 December 2026 21:01 Europe/London (design freeze: "ship a version to homepage ie the next version number and list on globalgrid2050.com"). Drone View (section 14) gets its next version, Drone View 4, release 20261206-drone-view-4 (cosmic d2988c0: train 4 ac0be44 plus train 4b, 132 kV at every height; explore-code run 47715907708; read back live 23:42Z), promoted with releases.py and a reason. One sentence is appended to the Drone View description, the existing words unchanged: "For everyone, from a child explorer to a power systems engineer: geospatial animation of the grid and navigation; an illustrative public-data model, not live, not for engineering studies." The 5 and 6 December releases are retained. Every other section, link and release unchanged.
Owner bundle: a5d21827f081214ac56a8b642a4ef967645f66c1 (homepage commit a5d2182 on top of b02484f). Seven files rehashed; two changed (index.html, data/homepage.json), five unchanged. Importer run against the new pin: all seven hashes verified; assembled root 73 lines, 71720 bytes, SHA-256 cee5bbfb60b692b254d8c9d6891dad265f03b9506a639bffc353d398d7d2a2ce.
Not done here: exact served-byte verification after Pages deploys (this machine's proxy refuses globalgrid2050.com to curl; a page fetch reads text only) and a browser check of the homepage. For the merger: after the deploy, compare the served root's SHA-256 with the value above.
Rollback: restore homepage_v180-owner.json as catalogue/homepage-owner.json (or revert this commit), deploy through the existing importer and Pages process, compare the root with homepage_v180.html.
