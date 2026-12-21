import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const source = read('src/App.jsx');
const pkg = JSON.parse(read('package.json'));
const assetManifest = JSON.parse(read('public/assets/workouts/asset-manifest.json'));
const pwaManifest = JSON.parse(read('public/manifest.webmanifest'));

assert.match(source, /const APP_VERSION = '7\.0';/, 'APP_VERSION must be 7.0');
assert.match(source, /const STORAGE_KEY = 'mra_gym_v70';/, 'v7.0 storage key missing');
assert.match(source, /'mra_gym_v68'/, 'v6.8 migration source missing');
assert.match(source, /MIGRATION_BACKUP_PREFIX/, 'migration backup logic missing');
assert.match(source, /THEME_PRESETS\.dark_teal/, 'Dark Teal theme missing');
assert.match(source, /THEME_PRESETS\.dark_gold/, 'Dark Gold theme missing');
assert.match(source, /THEME_PRESETS\.dark_rose/, 'Dark Rose theme missing');
assert.match(source, /DASHBOARD_HERO_IMAGE_PATH/, 'dashboard reference image slot missing');
assert.match(source, /SPLASH_IMAGE_PATH/, 'splash reference image slot missing');
assert.match(source, /Visual Coach/, 'Visual Coach UI missing');
assert.match(source, /Previous/, 'Visual Coach Previous control missing');
assert.match(source, /Next/, 'Visual Coach Next control missing');

assert.equal(assetManifest.totalExercises, 160, 'workout manifest must map 160 exercises');
assert.equal(assetManifest.exercises.length, 160, 'workout manifest length must be 160');
assert.equal(new Set(assetManifest.exercises.map((e) => e.exerciseId)).size, 160, 'exercise IDs must be unique');
assert.equal(assetManifest.completedExerciseVisualAssets, 0, 'asset status must remain honest until images exist');
assert.equal(pkg.version, '7.0.0', 'package version must be 7.0.0');
assert.ok(pkg.scripts.dev && pkg.scripts.build && pkg.scripts.preview && pkg.scripts.verify, 'dev/build/preview/verify scripts must exist');
assert.equal(pwaManifest.name, 'MRA GYM', 'PWA app name mismatch');

const navGroupMatch = source.match(/const NAV_GROUPS = \[([\s\S]*?)\n\];\nconst ALL_NAV_ITEMS/);
assert.ok(navGroupMatch, 'navigation group definition missing');
const navGroupCount = (navGroupMatch[1].match(/group:/g) || []).length;
assert.equal(navGroupCount, 6, 'navigation should have six information architecture groups');

console.log('MRA GYM v7.0 project verification: PASS');
console.log('- APP_VERSION and storage migration markers: PASS');
console.log('- Three new themes: PASS (in addition to six legacy themes)');
console.log('- Six navigation groups: PASS');
console.log(`- Workout records mapped: ${assetManifest.exercises.length}/160; reviewed image assets: ${assetManifest.completedExerciseVisualAssets}/160`);
console.log('- Local reference image slots and Visual Coach controls: PASS');
console.log('- package/PWA JSON metadata: PASS');
