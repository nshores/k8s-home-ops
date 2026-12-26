# Rice House

This directory holds the Home Assistant panel template, HTML, styles, WebGL
shaders, device controls, automatic lighting, camera previews and tablet mode.
The parent configuration registers the dashboard and versioned module.
Kustomize does not publish this directory.

## Build

Run these commands in this directory with Python 3.9+ and Node.js.
All build inputs are tracked here. Keep credentials out of this public repository.

```sh
python3 build.py
node --check dist/www/rice/rice-house-v8.js
node test.cjs
```

- `model/vertices.bin` contains little-endian float32 positions, normals and RGB
  triples, 36 bytes per vertex. Each row of `model/parts.json` gives the floor,
  part name, first vertex and vertex count.
- `devices.json` lists the key, label, room index, x/y/z coordinates, type
  and fallback entity ID for each pin. The dashboard's devices map overrides
  these defaults. Keep both in sync when renaming entities.
- Room centers, activity triggers, weather and garage contact defaults live
  in `rice-house.js.in`. Dashboard overrides and extra entities live in
  `rice-house.yaml.in`.

Edit layout.html and style.css for presentation, rice-house.js.in for behavior
and rice-house.yaml.in for the dashboard. The builder substitutes each
double-at marker once. HTML and CSS are embedded in a JavaScript template
literal, so escape backticks and literal dollar-brace sequences.

## Rendering and rollback

The builder bakes contact shadows from the existing mesh into two channels of
a 256 × 512 texture. The third channel carries grain for materials.glsl.
The renderer draws each slab again below its original position as a base.
The baked data lives inside the JS module. No extra network requests are needed.

Publish only dist/www/rice/rice-house-v8.js to /config/www/rice/ for the v8
upgrade. Build in a clean output directory to avoid copying stale assets.
Keep the original rice-house.js on the volume. The panel YAML is unchanged.

To roll back, restore the single frontend module URL in ../configuration.yaml
from /local/rice/rice-house-v8.js to /local/rice/rice-house.js?v=7.
Reconcile the home Flux kustomization, confirm the ConfigMap matches, restart
the Home Assistant deployment to refresh its subPath mount and reload clients.
The original v7 JS SHA-256 is
`3aeb1129eec6dc343c904a7a454d611ea98964031d34bdd8f465e08e1f93acf5`.

Anyone with network access to Home Assistant can download the bundled model
and default entity IDs under /local. Camera images require the current session.
The entry graphic infers position from lock state. Check the physical door
before relying on it. Garage actions require a matching contact reading.
