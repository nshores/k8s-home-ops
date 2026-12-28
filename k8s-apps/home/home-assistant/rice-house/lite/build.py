import base64
from pathlib import Path

root = Path(__file__).parent
output = root / "dist"
output.mkdir(exist_ok=True)
payload = base64.b64encode((root / "packed.bin").read_bytes()).decode()
template = (root / "lite.js.in").read_text()
(output / "rice-house-v10c-lite.js").write_text(template.replace("@@payload@@", payload))
