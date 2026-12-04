// Loads theme.config.json, applies command-line overrides, and validates the result.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

// Defaults used for any setting the config file leaves out.
export const DEFAULTS = {
  name: 'Winter Calm',
  size: '3840x1600',
  jpegQuality: 92,
  slideshow: { intervalMinutes: 30, shuffle: true },
  accentColor: '#5C7A94',
  colorMode: 'keep',
};

const COLOR_MODES = ['dark', 'light', 'keep'];
const TOP_KEYS = new Set([...Object.keys(DEFAULTS), '$schema', '_comment']);
const SLIDESHOW_KEYS = new Set(Object.keys(DEFAULTS.slideshow));

export const USAGE = `Usage: npm run build -- [options]

Options override theme.config.json for this build only:
  --config <file>        Use a different config file (default: theme.config.json)
  --name <text>          Theme name shown in Settings
  --size <WxH>           Wallpaper size, e.g. 3440x1440
  --quality <1-100>      JPEG quality
  --interval <minutes>   Minutes between slideshow changes
  --shuffle, --no-shuffle
  --accent <#RRGGBB>     Accent color
  --mode <dark|light|keep>  Windows color mode ("keep" leaves the user's setting alone)
  -h, --help             Show this help`;

class ConfigError extends Error {
  constructor(source, problems) {
    super(`Invalid settings${source ? ` (${source})` : ''}:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'ConfigError';
  }
}

function parseCli(argv) {
  const { values } = parseArgs({
    args: argv,
    allowNegative: true,
    strict: true,
    options: {
      config: { type: 'string' },
      name: { type: 'string' },
      size: { type: 'string' },
      quality: { type: 'string' },
      interval: { type: 'string' },
      shuffle: { type: 'boolean' },
      accent: { type: 'string' },
      mode: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  return values;
}

// CLI values arrive as strings; numbers are converted only if they look like numbers,
// so validation can report e.g. --quality abc clearly.
const num = (v) => (v !== undefined && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

export async function loadConfig(root, argv = process.argv.slice(2)) {
  let cli;
  try {
    cli = parseCli(argv);
  } catch (err) {
    throw new ConfigError('command line', [`${err.message}. Run with --help to see the options.`]);
  }
  if (cli.help) return { help: true };

  const file = path.resolve(root, cli.config ?? 'theme.config.json');
  const source = path.relative(root, file) || file;
  let fromFile = {};
  if (existsSync(file)) {
    try {
      fromFile = JSON.parse(await readFile(file, 'utf8'));
    } catch (err) {
      throw new ConfigError(source, [`not valid JSON: ${err.message}`]);
    }
    if (typeof fromFile !== 'object' || fromFile === null || Array.isArray(fromFile)) {
      throw new ConfigError(source, ['must contain a JSON object, e.g. { "name": "Winter Calm" }']);
    }
  } else if (cli.config) {
    throw new ConfigError('command line', [`--config: file not found: ${file}`]);
  }

  const problems = [];
  for (const key of Object.keys(fromFile)) {
    if (!TOP_KEYS.has(key)) problems.push(`unknown setting "${key}" (expected one of: ${Object.keys(DEFAULTS).join(', ')})`);
  }
  const fileSlideshow = fromFile.slideshow ?? {};
  if (typeof fileSlideshow !== 'object' || Array.isArray(fileSlideshow) || fileSlideshow === null) {
    problems.push('"slideshow" must be an object like { "intervalMinutes": 30, "shuffle": true }');
  } else {
    for (const key of Object.keys(fileSlideshow)) {
      if (!SLIDESHOW_KEYS.has(key)) problems.push(`unknown setting "slideshow.${key}" (expected intervalMinutes or shuffle)`);
    }
  }
  if (problems.length) throw new ConfigError(source, problems);

  // Merge: defaults <- file <- command line.
  const merged = {
    name: cli.name ?? fromFile.name ?? DEFAULTS.name,
    size: cli.size ?? fromFile.size ?? DEFAULTS.size,
    jpegQuality: num(cli.quality) ?? fromFile.jpegQuality ?? DEFAULTS.jpegQuality,
    slideshow: {
      intervalMinutes: num(cli.interval) ?? fileSlideshow.intervalMinutes ?? DEFAULTS.slideshow.intervalMinutes,
      shuffle: cli.shuffle ?? fileSlideshow.shuffle ?? DEFAULTS.slideshow.shuffle,
    },
    accentColor: cli.accent ?? fromFile.accentColor ?? DEFAULTS.accentColor,
    colorMode: cli.mode ?? fromFile.colorMode ?? DEFAULTS.colorMode,
  };
  // Label each value with where it came from, so error messages point at the right place.
  const from = (cliKey, fileKey) => (cli[cliKey] !== undefined ? `--${cliKey}` : `"${fileKey}" in ${source}`);

  const config = validate(merged, from, problems);
  // Each problem names its own source (a --flag or a setting in the file).
  if (problems.length) throw new ConfigError(null, problems);

  const fileSize = fromFile.size ?? DEFAULTS.size;
  config.sizeOverridden = cli.size !== undefined && cli.size.toLowerCase() !== String(fileSize).toLowerCase();
  return config;
}

function validate(c, from, problems) {
  const out = { ...c, slideshow: { ...c.slideshow } };

  // name: becomes the .theme file and install folder name, so it must be a valid Windows file name.
  if (typeof c.name !== 'string' || !c.name.trim()) {
    problems.push(`${from('name', 'name')} must be a non-empty string`);
  } else if (/[<>:"/\\|?*\x00-\x1f]/.test(c.name) || /[. ]$/.test(c.name) || c.name.length > 64) {
    problems.push(`${from('name', 'name')} "${c.name}" can't be used as a Windows file name (no <>:"/\\|?* characters, no trailing dot or space, at most 64 characters)`);
  } else {
    out.name = c.name.trim();
  }

  const m = typeof c.size === 'string' && c.size.trim().match(/^(\d+)\s*[xX×]\s*(\d+)$/);
  if (!m) {
    problems.push(`${from('size', 'size')} must look like "3840x1600" (got ${JSON.stringify(c.size)})`);
  } else {
    const [w, h] = [Number(m[1]), Number(m[2])];
    if (w < 640 || h < 480 || w > 16384 || h > 16384) {
      problems.push(`${from('size', 'size')} ${w}x${h} is out of range (640x480 to 16384x16384)`);
    }
    out.width = w;
    out.height = h;
  }

  if (!Number.isInteger(c.jpegQuality) || c.jpegQuality < 1 || c.jpegQuality > 100) {
    problems.push(`${from('quality', 'jpegQuality')} must be a whole number from 1 to 100 (got ${JSON.stringify(c.jpegQuality)})`);
  }

  const mins = c.slideshow.intervalMinutes;
  if (typeof mins !== 'number' || !Number.isFinite(mins) || mins < 1 || mins > 1440) {
    problems.push(`${from('interval', 'slideshow.intervalMinutes')} must be a number of minutes from 1 to 1440 (got ${JSON.stringify(mins)})`);
  }
  if (typeof c.slideshow.shuffle !== 'boolean') {
    problems.push(`${from('shuffle', 'slideshow.shuffle')} must be true or false (got ${JSON.stringify(c.slideshow.shuffle)})`);
  }

  const hex = typeof c.accentColor === 'string' && c.accentColor.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!hex) {
    problems.push(`${from('accent', 'accentColor')} must be a hex color like "#5C7A94" (got ${JSON.stringify(c.accentColor)})`);
  } else {
    out.accentColor = `#${hex[1].toUpperCase()}`;
  }

  if (!COLOR_MODES.includes(c.colorMode)) {
    problems.push(`${from('mode', 'colorMode')} must be one of ${COLOR_MODES.map((x) => `"${x}"`).join(', ')} (got ${JSON.stringify(c.colorMode)})`);
  }
  return out;
}
