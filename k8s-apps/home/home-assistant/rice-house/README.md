# Rice House

This directory holds the Home Assistant panel template, HTML, styles, WebGL
shaders, device controls, automatic lighting, camera previews and tablet mode.
The parent configuration registers the dashboard and versioned module.
Kustomize does not publish this directory.

## Build

Use Python 3.9+ and a trusted copy of the private input archive. It contains
JavaScript fragments, the house mesh, room and pin coordinates, entity mappings
and event sources. Store it with the private backups. Never commit the archive
or generated files.

```sh
python3 build.py /path/to/RiceHouse-private-inputs.zip
node --check dist/www/rice/rice-house.js
node test.cjs
```

Edit layout.html and style.css for presentation, rice-house.js.in for behavior
and rice-house.yaml.in for the dashboard. The builder substitutes each
double-at marker once. HTML and CSS are embedded in a JavaScript template
literal, so escape backticks and literal dollar-brace sequences.

## Release

Back up both existing files outside the web root. Copy the contents of dist/
to the persistent /config volume, preserving relative paths. Compare hashes
before updating the module version in ../configuration.yaml. After Flux
syncs the ConfigMap, restart Home Assistant to refresh the subPath mount.
Reload clients and verify the panel with a signed-in browser. For rollback,
restore both files and the previous module version.

Anyone with network access to Home Assistant can download the bundled model
and default entity IDs under /local. Camera images require the current session.
The entry graphic infers position from lock state. Check the physical door
before relying on it. Garage actions require a matching contact reading.
