# Night Shift · Phase 1, Checkpoint 1

Architectural lighting and composition study, 24 December 2026. These offline renders depict a fictional clinical building and dining pavilion. The labels in the service deck identify software in the portfolio demo. The hardware is an illustration. No client facilities, customer information or live measurements are represented.

## Review

| Frame | Camera                         | Pixel dimensions | What to inspect                                                                                                               |
| ----- | ------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1     | [Desktop](review/hero.png)     | 3840 × 2160      | The first 38% of the frame stays clear for type. Follow the mechanical seam into the rising ribbon.                           |
| 2     | [Exploded](review/section.png) | 3200 × 3200      | Roof, operations, reception and terrace lift apart. Two trays slide forward to expose the control plane and data connections. |
| 3     | [Portrait](review/mobile.png)  | 1080 × 1920      | A separate camera keeps the entry and base together and carries the ribbon through the top of the frame.                      |
| 4     | [Detail](review/detail.png)    | 2880 × 2025      | Inspect the brushed mullions against cast glass, the verdigris on the copper band and the shadow below the porcelain edge.    |

[Open the scene](scene/Night-Shift.blend) in Blender 5.3. Each timeline marker selects a camera and a pose. The saved output size is desktop. For manual renders, set the dimensions in the table for the selected camera. The authoring script sets them automatically. Objects used in only one pose move outside the other camera views. The four poses are independent stills.

## Reproduction

The scene is self-contained. The procedural rebuild uses Blender's bundled Python and checks for the RTX 5060 OptiX device. The reference run used Cycles GPU, adaptive sampling up to 96 samples, OpenImageDenoise and AgX Medium High Contrast. Use PowerShell from the repository root. This command regenerates the scene, triangle report and four PNGs, replacing the existing copies.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -t 12 --factory-startup --python-exit-code 1 -P studio/author/studio.py -- --shots hero,section,mobile,detail --samples 96 --save --final
```

For a test frame, use the same command with the arguments after `--` replaced by `--shots hero --size 1280 --samples 12 --tag lighting`. Trial images in `studies/` and logs in `logs/` stay local. The authoring pipeline is independent of the website build.

## Geometry and delivery estimate

The saved scene contains **1,287,190 evaluated triangles** across all assemblies, including the hidden section guides. [Geometry counts](scene/geometry.json) include bevels and lettering. The return loop alone accounts for 490,308 triangles.

For the complete desktop scene, allow **1.5–3 MB** for a meshopt-compressed GLB and **3–6 MB** for separate KTX2 textures. This assumes a simplified mesh with around 120–200 thousand triangles, shared foliage and fittings, and baked small details. Two 2048² atlases and two 1024² detail maps at an effective 2–3 bits per texel with mipmaps would use about 3.5–5.3 MB. Glass fluting, corner highlights and contact shadows need comparison against the close-up after baking. No export, transfer size or browser performance has been measured at this checkpoint.
