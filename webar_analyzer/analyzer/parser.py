import json
import numpy as np

from . import config

DEFAULT_BATTERY_CAPACITY_MAH = {
    "Android": 4500,
    "iOS": 3582,
}

MODE_NAME_MAP = {
    "aframe_arjs": "A-Frame + AR.js",
    "aframe-ar": "A-Frame + AR.js",
    "aframe": "A-Frame + AR.js",
    "three_cv_opt": "Three.js + CV",
    "three_cv": "Three.js + CV",
    "three-cv": "Three.js + CV",
    "three_webxr": "Three.js + WebXR",
    "three-webxr": "Three.js + WebXR",
    "webxr": "Three.js + WebXR",
}

PROFILE_NAME_MAP = {
    "high": "Высокая нагрузка",
    "balanced": "Сбалансированный",
    "eco": "Энергосбережение",
}

STANDARD_SCENARIO_ORDER = [
    ("A-Frame + AR.js", "Высокая нагрузка", "A-Frame + AR.js\n(Высокий)"),
    ("A-Frame + AR.js", "Сбалансированный", "A-Frame + AR.js\n(Сбаланс.)"),
    ("Three.js + CV", "Сбалансированный", "Three.js + CV\n(Сбаланс.)"),
    ("Three.js + CV", "Энергосбережение", "Three.js + CV\n(Эконом)"),
    ("Three.js + WebXR", "Сбалансированный", "Three.js + WebXR\n(Сбаланс.)"),
]


def _to_float(value):
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        text = value.strip().replace("%", "").replace(",", ".")
        if not text or text.upper() in ("N/A", "NAN", "NONE", "NULL"):
            return None
        try:
            return float(text)
        except ValueError:
            return None
    return None


def _normalize_mode(raw_mode):
    if not raw_mode:
        return "Неизвестный режим"
    key = str(raw_mode).strip()
    return MODE_NAME_MAP.get(key.lower(), key)


def _normalize_profile(raw_profile):
    if not raw_profile:
        return "Сбалансированный"
    key = str(raw_profile).strip()
    return PROFILE_NAME_MAP.get(key.lower(), key)


def _detect_mode(data, records, filename):
    mode = data.get("mode") if isinstance(data, dict) else None
    if not mode and records:
        mode = records[0].get("mode")
    if not mode:
        lower = filename.lower()
        if "aframe" in lower:
            mode = "aframe_arjs"
        elif "webxr" in lower:
            mode = "three_webxr"
        elif "three_cv" in lower or "three-cv" in lower:
            mode = "three_cv_opt"
    return _normalize_mode(mode)


def _detect_profile(data, records):
    profile = None
    if isinstance(data, dict):
        cfg = data.get("config") or {}
        profile = cfg.get("profile") or data.get("profile")
    if not profile and records:
        profile = records[0].get("profile")
    return _normalize_profile(profile)


def _detect_platform(data, platform_hint):
    if platform_hint:
        return platform_hint
    if isinstance(data, dict):
        ua = str(data.get("userAgent") or data.get("platform") or "").lower()
        if "iphone" in ua or "ipad" in ua or "ios" in ua:
            return "iOS"
        if "android" in ua:
            return "Android"
    return "Android"


def parse_session_file(file_path, platform_hint=None):
    with open(file_path, "r", encoding="utf-8") as fh:
        data = json.load(fh)

    records = data.get("records", []) if isinstance(data, dict) else data
    if not isinstance(records, list) or not records:
        return None

    platform = _detect_platform(data, platform_hint)
    mode = _detect_mode(data, records, file_path.name)
    profile = _detect_profile(data, records)

    timestamps = []
    fps_list = []
    frame_ms_list = []
    js_ms_list = []
    draw_calls_list = []
    triangles_list = []
    battery_vals = []

    for rec in records:
        if not isinstance(rec, dict):
            continue
        ts = _to_float(rec.get("timestamp_s"))
        fps = _to_float(rec.get("fps"))
        if ts is None or fps is None:
            continue
        timestamps.append(ts)
        fps_list.append(fps)

        fm = _to_float(rec.get("frame_time_ms"))
        if fm is not None:
            frame_ms_list.append(fm)

        jm = _to_float(rec.get("js_time_ms"))
        if jm is not None:
            js_ms_list.append(jm)

        dc = _to_float(rec.get("draw_calls"))
        if dc is not None:
            draw_calls_list.append(dc)

        tr = _to_float(rec.get("triangles"))
        if tr is not None:
            triangles_list.append(tr)

        bat = _to_float(rec.get("battery_pct"))
        if bat is not None:
            battery_vals.append(bat)

    if not fps_list:
        return None

    fps_arr = np.array(fps_list, dtype=float)
    times_min = [t / 60.0 for t in timestamps]
    duration_min = max(timestamps) / 60.0 if timestamps else 0.0

    chunk = max(1, int(len(fps_arr) * 0.2))
    first_mean = float(np.mean(fps_arr[:chunk]))
    last_mean = float(np.mean(fps_arr[-chunk:]))
    fps_drop_pct = ((first_mean - last_mean) / first_mean * 100.0) if first_mean > 0 else 0.0

    capacity_map = getattr(config, "BATTERY_CAPACITY_MAH", DEFAULT_BATTERY_CAPACITY_MAH)
    capacity_mah = capacity_map.get(platform, DEFAULT_BATTERY_CAPACITY_MAH.get(platform, 4500))

    if len(battery_vals) >= 2:
        battery_drop_pct = float(battery_vals[0] - battery_vals[-1])
        battery_drop_mah = battery_drop_pct / 100.0 * capacity_mah
        battery_source = "JSON"
    else:
        battery_drop_pct = None
        battery_drop_mah = None
        battery_source = "Н/Д"

    fps_std_val = float(np.std(fps_arr))

    return {
        "platform": platform,
        "mode": mode,
        "profile": profile,
        "file": file_path.name,
        "samples": len(fps_list),
        "duration_min": duration_min,
        "fps_avg": float(np.mean(fps_arr)),
        "fps_min": float(np.min(fps_arr)),
        "fps_max": float(np.max(fps_arr)),
        "fps_std": fps_std_val,
        "fps_p5": float(np.percentile(fps_arr, 5)),
        "fps_drop_pct": fps_drop_pct,
        "throttling_drop_pct": fps_drop_pct,
        "frame_ms_avg": float(np.mean(frame_ms_list)) if frame_ms_list else 0.0,
        "js_ms_avg": float(np.mean(js_ms_list)) if js_ms_list else 0.0,
        "draw_calls_avg": float(np.mean(draw_calls_list)) if draw_calls_list else 0.0,
        "triangles_avg": float(np.mean(triangles_list)) if triangles_list else 0.0,
        "battery_drop_pct": battery_drop_pct,
        "battery_drop_mah": battery_drop_mah,
        "battery_source": battery_source,
        "times_min": times_min,
        "fps_series": fps_list,
    }


def load_all_sessions(android_dir=None, ios_dir=None):
    sessions = {}
    sources = [("Android", android_dir), ("iOS", ios_dir)]

    for platform_hint, folder in sources:
        if folder is None:
            continue
        if not folder.exists():
            print(f"[Warning] Directory not found: {folder}")
            continue
        json_files = sorted(folder.glob("*.json"))
        if not json_files:
            print(f"[Warning] No JSON files found in directory: {folder}")
            continue
        for file_path in json_files:
            try:
                parsed = parse_session_file(file_path, platform_hint)
            except Exception as exc:
                print(f"[Read Error] {file_path.name}: {exc}")
                continue
            if parsed is None:
                print(f"[Skipped] Empty or invalid records in file: {file_path.name}")
                continue
            key = (parsed["platform"], parsed["mode"], parsed["profile"])
            if key not in sessions or parsed["samples"] > sessions[key]["samples"]:
                sessions[key] = parsed
    return sessions


def get_ordered_scenarios(sessions):
    present = {(mode, profile) for _, mode, profile in sessions.keys()}
    result = []
    seen = set()

    raw_order = list(getattr(config, "SCENARIO_ORDER", [])) + list(STANDARD_SCENARIO_ORDER)
    for item in raw_order:
        if len(item) == 3:
            raw_m, raw_p, label = item
        elif len(item) == 2:
            raw_m, raw_p = item
            label = None
        else:
            continue

        norm_m = _normalize_mode(raw_m)
        norm_p = _normalize_profile(raw_p)
        if not label:
            short_p = {
                "Высокая нагрузка": "Высокий",
                "Сбалансированный": "Сбаланс.",
                "Энергосбережение": "Эконом",
            }.get(norm_p, norm_p)
            label = f"{norm_m}\n({short_p})"

        if (norm_m, norm_p) in present and (norm_m, norm_p) not in seen:
            result.append((norm_m, norm_p, label))
            seen.add((norm_m, norm_p))

    for mode, profile in sorted(present):
        if (mode, profile) not in seen:
            result.append((mode, profile, f"{mode}\n({profile})"))
            seen.add((mode, profile))

    return result