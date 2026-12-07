# Grid Explorer release preservation

The operative version stays 202609282123; 202610290235 remains a separate candidate. Neither is edited in place. The twelve existing dated release trees are pinned to their Git object IDs. The guard checks these identities before Pages builds. The PR check also rejects changes to any dated release already in the base tree. When promoting a new release, append its tree identity to protected-releases.json and record the previous/current pointer and test evidence. Do not replace historical versions, including their mod/ files. No new runtime rendering changes are proposed here because the original simulator is the visual benchmark; test a new dated candidate before changing latest/ or the homepage catalogue. A required branch check must be configured by the repository administrator to prevent bypass via direct pushes. This is a first layer of GridAtlas-style protection; it does not yet hash external dependencies or provide the GridAtlas composer.

## Appended 6 December 2026: 202612062324

A new dated release, 202612062324, was added (PR #254, merge f8b040f8) as a child of 202609282123, which is unchanged. It differs in two ways only: the GridAtlas data address now points to gridatlas.globalgrid2050.com, because the old ventusltd.github.io/gridatlas address redirects there and Safari refuses that redirect, which is why the lines and pylons disappeared; and a failed line load is now said on screen. Its tree identity is appended to protected-releases.json, along with the pointers (latest/ now opens it; the homepage change is PR #255) and the test evidence. The pylon art is September's, with the same files.


## Appended 7 December 2026: 202612070054 (candidate)

202612070054 is a dated child of 202612062324, which is unchanged. It fixes walk mode's bugs from GE-WALK-STUDY.md. It also lets Drone View open the walk at a place and heading (walk=1, bearing) and offers a way back (back, estate hosts only). Its tree identity is appended to protected-releases.json. latest/ and the homepage still open 202612062324; promoting the candidate is a separate, tested step.

## Appended 7 December 2026: 202612070220 (candidate)

202612070220 is a dated child of 202612070054, which is unchanged. Only mod/walk-fps.js and mod/substations.js differ. It continues the walk-mode work: the walker stops by the clock after a lifted or cancelled touch, the eye stays at 1.7 m at every look angle, leaving first person returns to the view walked in from, designs, table models, substation fences and pylon legs are solid, and a line under the cross gives the nearest pylon and substation with voltage, straight-line distance and direction. One behaviour is narrower and declared: on a tall phone the look now stops at about 62 degrees from straight down (65 on 430x932) instead of 55, because below that MapLibre 4 can only lift the camera, not tilt it; the nearest ground in view moves from 1.58 m to 1.65 m ahead. Its tree identity is appended to protected-releases.json. latest/ and the homepage still open 202612062324.
