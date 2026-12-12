"""Pack preselected, merged source windows using the SDK's UTF-8 budget."""

from datetime import datetime, timezone
import json


TITLE = "## Original source turns\n\n"


def render_turn(source):
    """Match the SDK's UTC ISO string without changing source metadata."""
    date = datetime.fromisoformat(source["saidAt"])
    if date.tzinfo is None or date.microsecond % 1000:
        raise ValueError("Expected an unambiguous timestamp at millisecond precision")
    instant = date.astimezone(timezone.utc).isoformat(timespec="milliseconds")
    fields = {
        "id": source["id"],
        "role": source["role"],
        "saidAt": instant.replace("+00:00", "Z"),
        "text": source["text"],
    }
    return json.dumps(fields, ensure_ascii=False, separators=(",", ":"))


def pack_windows(windows, budget):
    """Admit ranked anchors first, then their neighbors in distance order.

    Input windows must already be merged, ranked and cut to the requested
    count. Retain each window's transcript order and original date sort key.
    """
    remaining = budget - len(TITLE.encode("utf-8"))
    admitted = {}
    seen = set()

    def take(source, separator):
        nonlocal remaining
        key = source["id"]
        if key in admitted:
            return
        wire = render_turn(source)
        cost = len(wire.encode("utf-8")) + separator
        if cost <= remaining:
            admitted[key] = wire
            remaining -= cost

    windows = list(windows)
    for window in windows:
        sources = {s["id"]: s for s in window["sources"]}
        if len(sources) != len(window["sources"]) or not seen.isdisjoint(sources):
            raise ValueError("Expected distinct source turns in merged windows")
        seen.update(sources)
        anchors = window["anchors"]
        if len(set(anchors)) != len(anchors) or not set(anchors).issubset(sources):
            raise ValueError("Expected unique anchors bound to their source window")
        for key in anchors:
            take(sources[key], 2)

    result = []
    for window in windows:
        anchors = [key for key in window["anchors"] if key in admitted]
        if not anchors:
            continue
        sources = window["sources"]
        positions = [i for i, s in enumerate(sources) if s["id"] in anchors]
        for i in sorted(range(len(sources)), key=lambda j: min(abs(j - p) for p in positions)):
            take(sources[i], 1)
        kept = [s for s in sources if s["id"] in admitted]
        result.append({
            "sourceId": anchors[0],
            "anchors": anchors,
            "turnIds": [s["id"] for s in kept],
            "sources": kept,
            "created_at": kept[0]["saidAt"],
            "memory": "\n".join(admitted[s["id"]] for s in kept),
            "timestampSource": "original-corpus-date",
        })
    return result
