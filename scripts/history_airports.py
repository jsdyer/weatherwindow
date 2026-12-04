"""Refresh the small reviewed airport link directory separately from live weather checks."""
import json
from pathlib import Path
from urllib.request import urlopen

BASE = "https://coolcode.ca/forecastreceipt/data/"
TARGET = Path(__file__).resolve().parents[1] / "web/data/history-airports.json"


def directory(index, codes):
    airports = []
    for slug, row in index["stations"].items():
        if not (-90 <= row["lat"] <= 90 and -180 <= row["lon"] <= 180):
            raise ValueError(f"Invalid coordinates for {slug}")
        airports.append(dict(slug=slug, name=row["name"], lat=row["lat"], lon=row["lon"],
                             climate=row["climate_id"], icao=codes.get(slug)))
    if not airports:
        raise ValueError("No forecast airports")
    return dict(checked=index["checked"][:10], airports=airports)


if __name__ == "__main__":
    def read(name):
        with urlopen(BASE + name, timeout=60) as response:
            return json.load(response)
    result = directory(read("index.json"), read("flight-codes.json"))
    TARGET.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
