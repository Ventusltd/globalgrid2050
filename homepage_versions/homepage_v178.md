# Homepage restore point V178

Source domain main: 0aca5121f0795e469b6cf4fc3d3b628edba8d883
Previous owner bundle: 551a7625b02ddb7b3e6e0181cc643b8114c7fc06
Snapshot: homepage_v178.html, the root that scripts/import_homepage_owner.py assembles from the prior pin (the bytes Deploy GlobalGrid2050 Pages runs 47594144017 and 47599945481 published for 0aca512; their build and deploy jobs succeeded, a later unrelated V9.22 acceptance job failed).
Prior owner pin retained in homepage_v178-owner.json.
Restore-point measurement workflow: https://github.com/Ventusltd/globalgrid2050/actions/runs/47642666457 (success, on 0aca512, before edits).
Folder file count before change: 320 files.
Lines: 72; words: 4461; characters: 70695; bytes: 70711.
SHA-256: 7e9bb9e89f37d6623cce557cda6326e3de45296f383c890758f24012cef089cd.
Intention: owner request in chat, 6 December 2026 11:07 Europe/London. Drone View (Pilot) becomes its own homepage section, 14, after 13 Explore Code, with one line of plain copy and a launch link to https://code.globalgrid2050.com/explore-code/pilot/. The drone-view entity keeps its ID and moves out from under 01 Grid Explorer (one parent per entity; only root entities in view.items), and 01 keeps a short pointer ("Drone View now has its own section, 14."). New release 20261206-pilot (cosmic 51bebf8) promoted with a reason; the 5 December release is retained. Every other section, link and release unchanged.
Owner bundle: cba43d2c32ff9cb64ef3309178e2e0275d37b88c (homepage commit cba43d2 on top of 551a762). Seven files rehashed; two changed (index.html, data/homepage.json), five unchanged. Importer run against the new pin: all seven hashes verified from raw.githubusercontent.com; assembled root 73 lines, 70589 bytes, SHA-256 b98094ff131bd90420957c0477da14293efaeb959ca9bfd19486f2f7edec4616.
Rollback: restore homepage_v178-owner.json as catalogue/homepage-owner.json, deploy through the existing importer and Pages process, compare the root with homepage_v178.html.
