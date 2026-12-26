"""Assemble the Rice House UI using trusted, private household inputs."""
import argparse
import base64
import json
import re
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent


def build(inputs, output):
    with ZipFile(inputs) as archive:
        fields = {
            key: archive.read(key + ".txt").decode("utf-8")
            for key in ("mesh", "parts", "rooms", "items", "contact", "weather", "events", "bindings")
        }
    fields["style.css"] = (ROOT / "style.css").read_text()
    fields["layout.html"] = (ROOT / "layout.html").read_text().removesuffix("\n")

    # Each WebGL vertex contains position, normal and RGB as nine float32s.
    size = len(base64.b64decode(fields["mesh"], validate=True))
    parts = json.loads(fields["parts"])
    if not parts or size % 36 or any(
        start < 0 or count <= 0 or (start + count) * 36 > size
        for _, _, start, count in parts
    ):
        raise ValueError("Mesh and draw ranges do not match")

    def render(name):
        source = (ROOT / name).read_text()
        return re.sub(r"@@([\w.]+)@@", lambda m: fields[m[1]], source)

    script = render("rice-house.js.in")
    dashboard = render("rice-house.yaml.in").rstrip() + "\n"
    assets = output / "www" / "rice"
    assets.mkdir(parents=True, exist_ok=True)
    (assets / "rice-house.js").write_text(script)
    (output / "rice-house.yaml").write_text(dashboard)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    build(args.inputs, args.output)
