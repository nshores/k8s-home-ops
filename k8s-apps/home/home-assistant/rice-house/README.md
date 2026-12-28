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
node --check dist/www/rice/rice-house-v9.js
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

The v9 module embeds the mesh, lighting and surface maps. It requires WebGL
and gzip DecompressionStream. To regenerate maps/ao.bin and maps/uv.bin
after geometry changes, compile bake.cpp as described in its header and run
./bake here. The remaining maps use CC0 assets from Poly Haven:
https://polyhaven.com/a/wood_table_001, https://polyhaven.com/a/fabric_pattern_07,
https://polyhaven.com/a/marble_01 and https://polyhaven.com/a/lebombo.

Publish only dist/www/rice/rice-house-v9.js to /config/www/rice/.
Keep v8 on the volume. The panel YAML is unchanged.

To roll back, restore the frontend URL in ../configuration.yaml
from /local/rice/rice-house-v9.js to /local/rice/rice-house-v8.js.
Reconcile the home Flux kustomization, confirm the ConfigMap matches, restart
the Home Assistant deployment to refresh its subPath mount and reload clients.
The v8 JS SHA-256 is
`b43c3b0470b8b5dc7b2f89cc69d472962a600041dad2ea6e4c3e8fbb9b12ea43`.

Anyone with network access to Home Assistant can download the bundled model
and default entity IDs under /local. Camera images require the current session.
The entry graphic infers position from lock state. Check the physical door
before relying on it. Garage actions require a matching contact reading.

## Fire tablets (v10 Lite)

From lite/ run `python3 build.py && node testlite.cjs`. The packed mesh includes
baked shading. Copy dist/rice-house-v10c-lite.js and rice-house-auto-v10c.js to
/config/www/rice/ alongside the existing rice-house-v9.js. Only register
rice-house-auto-v10c.js in extra_module_url. Fire tablets use Lite and other
clients import v9. Lite hides pins and reduces resolution during motion.

Cinema rotates once every two minutes at up to 20 FPS unless reduced motion is enabled. Tap to exit.

For rollback, revert the configuration.yaml URL to /local/rice/rice-house-auto-v10.js,
reconcile home, verify the ConfigMap and restart HA as above. Reload clients.
