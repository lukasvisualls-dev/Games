# Costa / 2.6.0 development candidate
This branch is deliberately not a stable JARVIS update. It adds a new selectable Costa map without changing other maps, characters, or the release catalogs. The existing map named Costa was not present in the verified source, so this candidate uses the original tropical layout as its base.
 
## Source geometry and licenses
- WeedsJS 0.24.1, https://github.com/maxliebscher/WeedsJS — selected geometry generated from CPU geometry API.
- KonstruktJS 0.12.1, https://github.com/maxliebscher/KonstruktJS — bench, ranch fence and boardwalk geometry generated from the structure API. Boardwalk is available in the asset data but not placed.
- animaJS 0.7.1, https://github.com/maxliebscher/animaJS — deer, horse, red fox and cow far meshes. The current movement is a decorative positional prototype, not the native skeletal animation or ecology system.
- wobble-fx, https://github.com/dxu/wobble-fx — swell coefficients adapted from realistic-water/docs/waves.js. The current shader intentionally does not use the full wave simulation, reflection buffers, scene refraction, nor shore foam. Snow is a local particle prototype; no tracks or accumulation yet.
- FireyJS, https://github.com/maxliebscher/FireyJS — reviewed; the upstream renderer was not integrated. Lava and local ash particles are original simplified effects, without damage or propagation.
 
The source model data was converted offline with Three.js r187 from the supplied Wobble FX archive, while the game itself retains r149. Geometry data is packed into typed arrays for legacy rendering. License texts follow in COSTA-LICENSES.txt.

## Remaining release gates
Full WebGL and visual validation, real native animal motion, additional aquatic/plant/structure placement, safe collision traversal, collision and navigation validation for 75 bots, lava gameplay/authoritative multiplayer, performance measurements, and the real game package with SHA256 and catalog synchronization. Do not publish as an official release until these gates are complete.
