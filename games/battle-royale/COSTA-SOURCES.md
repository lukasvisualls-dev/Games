# Costa / 2.6.0 development candidate
This branch is deliberately not a stable JARVIS update. It adds a new selectable Costa map without changing other maps, characters, or the release catalogs. The existing map named Costa was not present in the verified source, so this candidate uses the original tropical layout as its base.
 
## Source geometry and licenses
- WeedsJS 0.24.1, https://github.com/maxliebscher/WeedsJS — selected geometry generated from CPU geometry API.
- KonstruktJS 0.12.1, https://github.com/maxliebscher/KonstruktJS — bench, ranch fence and boardwalk geometry generated from the structure API. Boardwalk is available in the asset data but not placed.
- animaJS 0.7.1, https://github.com/maxliebscher/animaJS — deer, horse, red fox, cow, sheep, goat, pig, wild boar, border collie, domestic cat wild rabbit, hen, mallard, song thrush, common frog, fire salamander and small white butterfly far meshes. Native walk, run, feed, idle and rest matrix clips sampled offline from the animaJS movement code and skin weights, rendered by the legacy Three.js GPU skinning path. Seventeen species; selected multipart animations use the native group renderer matrix output for wing motion, swimming, hopping and crawling. full ecology is not integrated. Source motion references retained in COSTA-ANIMA-CREDITS.md and COSTA-ANIMA-MOTION-CREDITS.md.
- wobble-fx, https://github.com/dxu/wobble-fx — swell coefficients adapted from realistic-water/docs/waves.js. The legacy shader adapts swell coefficients, licensed noise and caustics, terrain-depth absorption and shore foam. The full wave-field solver, planar reflection buffers and true scene refraction are not integrated. Snow is a local particle prototype; no tracks or accumulation yet.
- FireyJS, https://github.com/maxliebscher/FireyJS — legacy GLSL adaptations of the convection and fracture field, palette and campfire preset; local ember/fire/smoke particles and point light. Full volumetric renderer and fire propagation not integrated; lava is decorative and does not damage players.
 
The source model data was converted offline with Three.js r187 from the supplied Wobble FX archive, while the game itself retains r149. Geometry data is packed into typed arrays for legacy rendering. License texts follow in COSTA-LICENSES.txt.

## Remaining release gates
Hardware FPS and extended visual validation, complete state transitions, additional insect diversity and ecological behaviors, additional plant/structure placement, safe collision traversal, collision and navigation validation for 75 bots, lava gameplay/authoritative multiplayer, performance measurements, and the real game package with SHA256 and catalog synchronization. Do not publish as an official release until these gates are complete.
