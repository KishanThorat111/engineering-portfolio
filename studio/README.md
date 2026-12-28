# Breakwater · Local portfolio review

The homepage at `/` renders the pavilion in WebGL2. The five inspection layers respond to pointer, scroll and keyboard input. The work index at `/work/` runs without WebGL or scripts. The demonstrations under `/live/` are recorded. Only the local paired preview can create a phone session.

## Local review

From the repository root, start the paired preview on trusted Wi-Fi. The server reads the combined build and its generated headers. Keep that terminal open.

```powershell
npm run build
node scripts/paired-preview.mjs
```

1. Open [the desktop preview](http://127.0.0.1:4321/). Choose **Inspect layers → 01 Physical entry → QR phone pairing**.
2. Scan the displayed QR from a phone on the same network, or choose **Open operator view in new tab**. Submit a demo request, then acknowledge and resolve it on the desktop. The ID must match on both screens.
3. Sessions expire after ten minutes. Restart after changing networks and scan a fresh QR. The preview uses HTTP and exposes only the controller and operator socket on the selected Wi-Fi subnet. Set `PAIR_INTERFACE` to select another adapter. The desktop remains on loopback.

For a loopback-only review without phone pairing, use `node scripts/hero-preview.mjs` instead. Stop either server with Ctrl+C before starting the other.

In another terminal, use `node scripts/work-verify.mjs` for work-page checks and `node scripts/hero-verify.mjs` with the paired preview for the WebGL inspection. The latter captures the canvas and DOM together under `build/hero/`. The `hero-ready` mark follows the first draw submission. The transfer test counts requests started by that mark. Frame measurements count intervals containing draws. The mobile profile emulates a viewport on the same GPU.

Run `node scripts/pairing-test.mjs` for the isolated Worker protocol and expiry tests. With the paired preview running, `node scripts/paired-browser.mjs` drives both screens in Chrome and decodes the QR pixels using Python and OpenCV.

## Rebuilding the browser assets

The browser files in `apps/static/public/breakwater/` are precomputed. The website build needs neither Blender nor the source images. These commands regenerate the browser assets from the existing scene and approved images without rendering any new frames.

```powershell
$env:BLENDER_BIN = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $env:BLENDER_BIN -b studio/scene/Breakwater.blend --python-exit-code 1 -P studio/pipeline/export.py
node studio/maps/lighting.mjs
node studio/maps/twilight.mjs
```

- The exporter groups moving assemblies, removes subpixel bevels and packs their material attributes into a Meshopt GLB. The packer decodes its output to verify normals, bounds and index ranges. The viewer uses a separate worker with the JavaScript decoder under the existing CSP.
- The opening draw uses a ruled roof, proxy walls, steps and two optical carriers. Once the scene responds to input, the browser requests the GLB, a higher-resolution view and the section map. The local server serves them from the same origin.
- WebP maps project the approved lighting onto the geometry in its rest and inspection poses. The mapping is valid for the authored parallax and cutaway path. A free orbit would reveal missing surfaces and would need additional bakes. The sky follows the Blender ridges. The water uses a reduced-resolution reflected camera pass, a tiled normal field and a pointer-driven optical shader.
- The previous proposal below is historical. The current build uses WebP and a reflection pass. All runtime measurements belong to the local browser report and phase log.

## Checkpoint 1.5 · Offline reference

Art-direction benchmark, 24 December 2026. The clinical setting is fictional. This is a studio interpretation of the portfolio demo. No client site, live measurement or customer data appears here.

| Blender frame | View                          | Output      | Inspection points                                                                                                                                           |
| ------------- | ----------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1             | [Shore](review/hero.png)      | 3840 × 2160 | Low camera, long approach, dusk light. The rising cantilever, steps and walking figures establish scale. Keep type in the darker upper left.                |
| 2             | [Shutter](review/section.png) | 3200 × 3200 | The building separates at the floor joints. Follow the conduits from the foundation to the nine-leaf optical selector, then to the cyan isolation boundary. |
| 3             | [Approach](review/mobile.png) | 1080 × 1920 | A dedicated portrait lens preserves the roof silhouette, entrance and water reflections.                                                                    |

The mark is an opening in stone, with brushed bronze returns, a recessed opal light and a ribbed face. Fine registration ticks run down both sides. Copper and nickel have directional grain. The lower assembly uses physical light guides and individual shutter leaves. Technical names are reserved for accessible HTML labels anchored to the mechanism. The stills do not depict measured events. Cyan is reserved for isolation.

[Scene](scene/Breakwater.blend) · [Evaluated geometry](scene/geometry.json) · [Previous benchmark](editions/01/README.md)

## Authoring and inspection

These are three independent still poses. Marker selection changes camera, assembly, environment and lighting. For manual renders set the dimensions above, also recorded on each camera. The script does that automatically. Section-only assemblies and the waterfront park outside their respective camera views. The poses are editorial frames, so interpolating between them is unsuitable for playback.

The complete scene contains **640,332** evaluated mesh triangles including the inspection hardware, distant landscape and furnishings. Intersecting parts and tiny bevels serve the offline cameras. Sending the authored meshes directly to a phone would waste geometry. Inspect the [shell function](author/shell.py), [optical assembly](author/iris.py), [materials and building](author/world.py) and [sky and cameras](author/photography.py) for the source parameters.

The benchmark uses Blender 5.3.0, Cycles on the RTX 5060 Laptop GPU via OptiX, up to 96 adaptive samples, OpenImageDenoise and AgX Medium High Contrast. This PowerShell command runs from the repository root and replaces the three current renders, scene and geometry report.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -t 12 --factory-startup --python-exit-code 1 -P studio/author/studio.py -- --shots hero,section,mobile --samples 96 --save --final
```

For a local study, replace the arguments after `--` with `--shots hero,detail --size 1280 --samples 16 --tag test`. The detail camera inspects the cross and copper reveals. Trial PNGs and logs stay local. The pipeline has no website build step.

## Checkpoint 1.5 · Original delivery proposal

These are future engineering targets. The review PNGs are offline references. No web implementation, export, runtime benchmark or deployment is included.

### First interaction

Count every cold response consumed through the first rendered response to a pointer, touch or keyboard input. Start with static HTML for the identity, work and contact links. Mount a single R3F root on the existing canvas. Register only required classes. Keep React DOM hydration, Drei, extra fonts, decoders and post-processing outside that path.

| Compressed response bodies                                   | Limit in decimal KB |
| ------------------------------------------------------------ | ------------------: |
| Three.js, React, R3F, Zustand and GSAP                       |                 235 |
| HTML, CSS and navigation                                     |                  24 |
| One local Latin WOFF2                                        |                  49 |
| Input, scene generator, motion bindings and GLSL             |                  56 |
| Small material atlas, interior masks and distant silhouettes |                  68 |
| Icons and miscellaneous responses                            |                  13 |
| **Total**                                                    |             **445** |

The 55 KB margin allows for variation and request overhead. At review time an **in-memory dependency-only probe** with the installed esbuild 0.28.2 in production mode used browser ESM, ES2022, minification and named exports. React hooks, R3F createRoot/events/extend, Zustand, the Three WebGL renderer, geometry, materials, instancing, cameras and texture primitives measured 192,728 bytes at gzip level 9. Including GSAP brought this to 220,442 bytes gzip or 205,536 bytes Brotli quality 6. Including the React DOM client as well raised gzip to 284,601 bytes. The probe excluded the actual application, generated scene, fonts and network headers. A cold browser waterfall must verify the complete threshold below 500,000 bytes.

### What earns geometry

- Generate a coarse ruled roof from the same parameter field as the reference, with instanced risers, mullions and fins. Keep the silhouette, window reveals, entry stairs and cross physically modelled in the first draw. Target 12–18k visible triangles and at most 25 draws. A local camera response must work with the detail host blocked.
- Use a single procedural sky, depth-separated ridge strips and a water shader. Sample a projected reflection strip with a rippled normal, fading it by view angle. Limit the shore camera travel to the valid projection. Use an analytic approximation for sunset, stairs and eave reflections while detail is unavailable. No second scene render each frame.
- Use view-dependent Fresnel and fluting normals over shallow interior layers, with occlusion and warm light baked per assembly. Keep contact shadows on the moving parts separable. Use a shared roughness/normal tile for the metals and filtered rib patterns at distance. Check temporal shimmer on the slats, glass and steps.
- After the first input-ready frame, allow up to 350 KB of meshopt geometry and 550 KB of KTX2 maps for the gallery, then up to 220 KB of geometry and 240 KB of KTX2 maps for the shutter on approach. Budget 240 KB separately for deferred decoders and loaders. Export sizes remain unverified. Use immutable, content-addressed R2 objects and one decode/upload batch at a time. Instance one shutter leaf nine times and one socket twelve times. Cull the exterior when inspecting the section. Aim for 45–65k visible triangles at peak and at most 45 draws.
- The selector will show a request only while the demo has a corresponding event. The isolation light changes on the verified boundary decision. Use HTML callouts for the trace and subsystem names. Local inspection can separate the layers without asserting any service state. Degraded operation must be labelled.
- Aim for a 16.7 ms frame interval at tier 2. Start near 1.3 million internal pixels on mid-range phones. Reduce pixel count, distant rib density and reflection detail automatically under sustained pressure. Retain the main silhouette and functional controls. Test the approach and opening on physical mobile hardware with a cold cache and slow assets. Log frame times, dropped frames, draw calls, upload stalls and real transfer bytes. Reduced motion uses direct state changes.

No measured frame rate or end-to-end transfer size is claimed.
