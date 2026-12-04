# Winter Calm — Windows theme pack

Turns your winter photos into a Windows 11 `.deskthemepack` with wallpapers sized for a **3840×1600** display. The slideshow changes every 30 minutes in shuffled order.

## Build

```
npm install        # first time only
# put your photos in ./photos  (jpg, png, webp, tiff, avif; export HEIC to JPEG first)
npm run build
```

Output: `dist/WinterCalm.deskthemepack`. Double-click it to install and apply.

## Cropping

Each photo is cropped to fill 3840×1600, a 2.4:1 frame, so most photos lose some of their top and bottom.
By default the crop keeps the most detailed part of the image. To pick the crop for a photo yourself, add it to `crops.json`:

```json
{ "lake.jpg": "bottom", "ridge.jpg": "top", "cabin.jpg": "center" }
```

The build lists any photos smaller than 3840×1600, since they get upscaled. Check those for softness.
Photos are processed in filename order, so a `01-`, `02-` prefix controls which one appears first.

## Settings

Edit the constants at the top of `scripts/build.mjs` to change the theme name, slideshow interval, shuffle, JPEG quality and accent color.

## CI and releases

GitHub Actions (`.github/workflows/build.yml`) builds the pack on Windows for every pull request and every push to `master`. It also runs `npm audit` and checks the pack's contents. The finished pack can be downloaded from the run's **Artifacts**.

To publish a release, push a version tag:

```
git tag v1.0.0
git push origin v1.0.0
```

The workflow then attaches `WinterCalm.deskthemepack` to a GitHub Release for that tag.
