"""Assemble the Rice House UI from the checked-in model and device mappings."""
import argparse
import shading
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def build(output):
    mesh = (ROOT / "model/vertices.bin").read_bytes()
    parts = json.loads((ROOT / "model/parts.json").read_text())
    fields = {
        "mesh": base64.b64encode(mesh).decode("ascii"),
        "parts": json.dumps(parts),
        "items": json.dumps(json.loads((ROOT / "devices.json").read_text())),
    }
    fields["style.css"] = (ROOT / "style.css").read_text()
    fields["layout.html"] = (ROOT / "layout.html").read_text().removesuffix("\n")

    # Each WebGL vertex contains position, normal and RGB as nine float32s.
    size = len(mesh)
    if not parts or size % 36 or any(
        start < 0 or count <= 0 or (start + count) * 36 > size
        for _, _, start, count in parts
    ):
        raise ValueError("Mesh and draw ranges do not match")

    fields["atlas"] = base64.b64encode(shading.bake(mesh, parts)).decode("ascii")
    fields["materials"] = (ROOT / "materials.glsl").read_text()

    def render(name):
        source = (ROOT / name).read_text()
        return re.sub(r"@@([\w.]+)@@", lambda m: fields[m[1]], source)

    script = render("rice-house.js.in")
    dashboard = render("rice-house.yaml.in").rstrip() + "\n"
    assets = output / "www" / "rice"
    assets.mkdir(parents=True, exist_ok=True)
    (assets / "rice-house-v8.js").write_text(script)
    (output / "rice-house.yaml").write_text(dashboard)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    build(args.output)
