'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const defaultRootDir = path.resolve(__dirname, '..');
const SERIES_VARIANTS = ['band-pro', 'band-pill', 'watch-square', 'watch-round'];

function findNodeModules(rootDir = defaultRootDir) {
  const candidates = [
    path.join(rootDir, 'node_modules'),
    path.join(rootDir, '..', 'band-browser', 'node_modules'),
    path.join(rootDir, '..', 'band-calc', 'node_modules'),
    path.join(rootDir, '..', 'HTMLLab', 'vela-quickapp', 'node_modules'),
  ];
  const found = candidates.find((dir) => fs.existsSync(path.join(dir, 'aiot-toolkit', 'lib', 'bin.js')));
  if (!found) {
    throw new Error('aiot-toolkit not found. Run npm install or check HTMLLab/vela-quickapp.');
  }
  return found;
}

function buildRpk({
  rootDir = defaultRootDir,
  mode = 'release',
  variant = 'band-pro',
  outPath,
  enableJsc = mode === 'release',
} = {}) {
  if (!['build', 'release'].includes(mode)) {
    throw new Error('Usage: build-rpk.cjs [--mode build|release] [--variant <name>] [--out <path>] [--no-jsc] [--all]');
  }
  const modulesDir = findNodeModules(rootDir);
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'band-notes-build-'));

  try {
    fs.cpSync(path.join(rootDir, 'src'), path.join(stage, 'src'), { recursive: true });
    if (variant && variant !== 'band-pro') {
      const variantDir = path.join(rootDir, 'variants', variant);
      if (!fs.existsSync(variantDir)) {
        throw new Error(`Missing variant directory: ${variantDir}`);
      }
      fs.cpSync(variantDir, path.join(stage, 'src'), { recursive: true, force: true });
    }
    fs.cpSync(path.join(rootDir, 'sign'), path.join(stage, 'sign'), { recursive: true });

    const manifest = JSON.parse(fs.readFileSync(path.join(stage, 'src', 'manifest.json'), 'utf8'));
    const stagePkg = {
      name: manifest.package || 'io.github.o_o1112.bandnotes',
      version: manifest.versionName || '1.0.0',
      private: true,
      devDependencies: { 'aiot-toolkit': '^2.0.5' },
    };
    fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(stagePkg, null, 2) + '\n');
    fs.symlinkSync(modulesDir, path.join(stage, 'node_modules'), 'junction');

    const toolkit = path.join(modulesDir, 'aiot-toolkit', 'lib', 'bin.js');
    const cliArgs = [toolkit, mode, ...(enableJsc ? ['--enable-jsc'] : [])];
    const res = spawnSync(process.execPath, cliArgs, {
      cwd: stage,
      stdio: 'inherit',
      env: process.env,
    });

    if (res.status !== 0) {
      throw new Error(`aiot-toolkit ${mode} exited with code ${res.status}`);
    }

    const distDir = path.join(stage, 'dist');
    const files = fs.existsSync(distDir) ? fs.readdirSync(distDir).filter((f) => f.endsWith('.rpk')) : [];
    if (files.length === 0) {
      throw new Error(`No .rpk produced in ${distDir}`);
    }

    const targetDir = path.join(rootDir, 'dist');
    fs.mkdirSync(targetDir, { recursive: true });
    const srcRpk = path.join(distDir, files[0]);
    const defaultName =
      variant && variant !== 'band-pro'
        ? `${manifest.package}.${variant}.${mode}.rpk`
        : `${manifest.package}.${mode}.rpk`;
    const finalPath = outPath || path.join(targetDir, defaultName);
    fs.mkdirSync(path.dirname(finalPath), { recursive: true });
    fs.copyFileSync(srcRpk, finalPath);

    const pluginDist = path.join(rootDir, 'astrobox-plugin', 'dist');
    if (fs.existsSync(pluginDist)) {
      for (const f of fs.readdirSync(pluginDist)) {
        if (f.endsWith('.abp')) {
          fs.copyFileSync(path.join(pluginDist, f), path.join(targetDir, f));
        }
      }
    }

    const sizeKB = (fs.statSync(finalPath).size / 1024).toFixed(1);
    console.log(`Built .rpk (${variant}): ${finalPath} (${sizeKB} KB)`);
    return finalPath;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function buildAllSeries({ rootDir = defaultRootDir, mode = 'release', enableJsc } = {}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'manifest.json'), 'utf8')).package;
  const distSeriesDir = path.join(rootDir, 'dist', 'series');
  const uploadDir = path.join(rootDir, 'dist', 'upload');
  const uploadSeriesDir = path.join(uploadDir, 'series');
  fs.mkdirSync(distSeriesDir, { recursive: true });
  fs.mkdirSync(uploadSeriesDir, { recursive: true });

  const built = [];
  for (const variant of SERIES_VARIANTS) {
    const outFile = path.join(distSeriesDir, `${pkg}.${variant}.${mode}.rpk`);
    buildRpk({ rootDir, mode, variant, outPath: outFile, enableJsc });
    fs.copyFileSync(outFile, path.join(uploadSeriesDir, path.basename(outFile)));
    if (variant === 'band-pro') {
      fs.copyFileSync(outFile, path.join(rootDir, 'dist', `${pkg}.${mode}.rpk`));
      fs.copyFileSync(outFile, path.join(uploadDir, `${pkg}.${mode}.rpk`));
    }
    built.push(outFile);
  }
  return built;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  let mode = 'release';
  let variant = 'band-pro';
  let outPath;
  let enableJsc;
  let all = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--mode' && args[i + 1]) mode = args[++i];
    else if (args[i] === '--variant' && args[i + 1]) variant = args[++i];
    else if (args[i] === '--out' && args[i + 1]) outPath = path.resolve(args[++i]);
    else if (args[i] === '--no-jsc') enableJsc = false;
    else if (args[i] === '--all') all = true;
  }
  if (all) {
    buildAllSeries({ mode, enableJsc });
  } else {
    buildRpk({ mode, variant, outPath, enableJsc });
  }
}

module.exports = { buildRpk, buildAllSeries, findNodeModules };
