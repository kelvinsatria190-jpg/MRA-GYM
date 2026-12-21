# MRA GYM — Release Notes v7.0

## Implemented in this source upgrade

- Version metadata raised to 7.0.0 and application storage key changed to `mra_gym_v70`.
- Migration path reads `mra_gym_v68`, `mra_gym_v67`, and the older legacy keys already supported by v6.8.
- Legacy payload backup is written before the new state is persisted; the new value is read back and checked. Legacy keys are retained.
- Three theme presets added: Dark Teal, Dark Gold, and Dark Rose. The six existing presets remain in place.
- Navigation information architecture reorganized into Beranda, Latihan, Progres, Kesehatan, Asisten, and Sistem.
- Splash screen and dashboard hero accept local WebP reference images with separate crop/overlay treatments and no random-photo fallback.
- Visual Coach detail controls include Previous, Next, phase selection, descriptive stage copy, and autoplay pause/resume.
- Existing React app, workout catalog, local state, and feature components are retained.
- Vite/Tailwind app scaffold, PWA metadata, install/build/preview scripts, and an offline structural verification script added.

## Explicitly not complete

- Reference photos were not supplied with the source upload. `splash-reference.webp` and `dashboard-reference.webp` therefore still need to be placed in `public/assets/brand/`.
- The 160 workout records are preserved and mapped in `asset-manifest.json`, but individual realistic photo/3D assets are not included. Current SVG illustrations remain the fallback (0/160 individual photo/3D assets completed).
- Full browser-based end-to-end testing and production build could not be run because npm package registry access failed in this environment.
