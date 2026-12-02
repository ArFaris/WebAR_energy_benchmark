from pathlib import Path

DEFAULT_ANDROID_DIR = Path(r"C:\Users\faris\OneDrive\Рабочий стол\Coursework\data_json\android")
DEFAULT_IOS_DIR = Path(r"C:\Users\faris\OneDrive\Рабочий стол\Coursework\data_json\ios")
OUTPUT_DIR_NAME = "webar_analysis_output"

BATTERY_CAPACITY_MAH = {
    "Android": 4500,
    "iOS": 3582,
}

MANUAL_BATTERY_DROP = {
    ("iOS", "aframe", "high"): None,
    ("iOS", "aframe", "balanced"): None,
    ("iOS", "three_cv", "balanced"): None,
    ("iOS", "three_cv", "eco"): None,
}

SCENARIO_ORDER = [
    ("aframe", "high", "A-Frame + AR.js\n(Высокий)"),
    ("aframe", "balanced", "A-Frame + AR.js\n(Сбаланс.)"),
    ("three_cv", "balanced", "Three.js + CV\n(Сбаланс.)"),
    ("three_cv", "eco", "Three.js + CV\n(Эконом)"),
    ("webxr", "balanced", "Three.js + WebXR\n(Сбаланс.)"),
]

MODE_LABELS = {
    "aframe": "A-Frame + AR.js",
    "three_cv": "Three.js + CV",
    "webxr": "Three.js + WebXR",
}

PROFILE_LABELS = {
    "high": "Высокая нагрузка",
    "balanced": "Сбалансированный",
    "eco": "Энергосбережение",
}

PLATFORM_COLORS = {
    "Android": "#C4A484",
    "iOS": "#F5EAD6",
}

PLATFORM_HATCHES = {
    "Android": "///",
    "iOS": "...",
}

LINE_PALETTE = [
    "#6B4F3B",
    "#B68F6D",
    "#3E3229",
    "#9C826B",
    "#D2B48C",
    "#5A4A3F",
]

LINE_STYLES = [
    "-",
    "--",
    "-.",
    ":",
    (0, (5, 2, 1, 2)),
    (0, (3, 1, 1, 1)),
]
