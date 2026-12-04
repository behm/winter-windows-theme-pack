# Winter Calm — Windows theme pack

Turns your winter photos into a Windows 11 `.deskthemepack` with wallpapers sized for a **3840×1600** display. The slideshow changes every 30 minutes in shuffled order.

## Build

```
npm install        # first time only
# put your photos in ./photos  (jpg, png, webp, tiff, avif; export HEIC to JPEG first)
npm run build
```

Output: `dist/WinterCalm-v<version>.deskthemepack`, where `<version>` comes from `package.json`. Double-click it to install and apply.

## Upgrading an installed copy

Windows installs a theme into a folder named after the `.theme` file inside the pack (`%LOCALAPPDATA%\Microsoft\Windows\Themes\Winter Calm`), not after the pack's filename. Installing a newer version usually adds a second "Winter Calm" (`Winter Calm (2)`, …). When Windows does overwrite the old copy, wallpapers removed in the new version stay behind and keep appearing in the slideshow. For a clean upgrade:

1. In **Settings › Personalization › Themes**, switch to any other theme. Windows won't delete the theme that's in use.
2. Right-click the old **Winter Calm** (and any duplicates) and choose **Delete**.
3. Double-click the new `.deskthemepack`.

For this reason the version goes only in the download's filename. The theme name stays "Winter Calm", because changing it would guarantee a duplicate entry with every release.

## Cropping

Each photo is cropped to fill 3840×1600, a 2.4:1 frame, so most photos lose some of their top and bottom.
By default the crop keeps the most detailed part of the image. To pick the crop for a photo yourself, add it to `crops.json`:

```json
{ "lake.jpg": "bottom", "ridge.jpg": "top", "cabin.jpg": "center" }
```

The build lists any photos smaller than 3840×1600, since they get upscaled. Check those for softness.
Photos are processed in filename order, so a `01-`, `02-` prefix controls which one appears first.

## Settings

The build reads `theme.config.json`:

```json
{
  "name": "Winter Calm",
  "size": "3840x1600",
  "jpegQuality": 92,
  "slideshow": { "intervalMinutes": 30, "shuffle": true },
  "accentColor": "#5C7A94",
  "colorMode": "dark"
}
```

| Setting | Meaning | Default if left out |
|---|---|---|
| `name` | Theme name in Settings. It also names the `.theme` file and the install folder, and (without spaces) the pack file. Changing it means an installed copy won't be upgraded in place; see above. | `Winter Calm` |
| `size` | Wallpaper size in pixels, `WIDTHxHEIGHT`. | `3840x1600` |
| `jpegQuality` | JPEG quality, 1–100. | `92` |
| `slideshow.intervalMinutes` | Minutes between wallpaper changes, 1–1440. | `30` |
| `slideshow.shuffle` | Random order (`true`) or filename order (`false`). | `true` |
| `accentColor` | Windows accent color, `#RRGGBB`. | `#5C7A94` |
| `colorMode` | `dark` or `light` switches Windows to that mode when the theme is applied. `keep` leaves the user's setting alone. | `keep` |

The build stops with a list of every problem if a setting is misspelled or out of range.

### One-off overrides

Command-line options override the config for a single build. For example, to build for a 3440×1440 monitor without changing dark/light mode:

```
npm run build -- --size 3440x1440 --mode keep
```

When `--size` differs from the config, the size is added to the pack's filename (`WinterCalm-v1.1.0-3440x1440.deskthemepack`). Run `npm run build -- --help` for all options (`--config`, `--name`, `--size`, `--quality`, `--interval`, `--shuffle`/`--no-shuffle`, `--accent`, `--mode`).

## CI and releases

GitHub Actions (`.github/workflows/build.yml`) builds the pack on Windows for every pull request and every push to `master`. It also runs `npm audit` and checks the pack's contents. The finished pack can be downloaded from the run's **Artifacts**.

To publish a release, bump `version` in `package.json` (to keep local builds in step), merge, then push a matching tag:

```
git tag v1.1.0
git push origin v1.1.0
```

The workflow names the pack after the tag (`WinterCalm-v1.1.0.deskthemepack`) and attaches it to a GitHub Release. The release notes begin with the install and upgrade steps from `.github/release-notes.md`, followed by the automatically generated list of changes.
