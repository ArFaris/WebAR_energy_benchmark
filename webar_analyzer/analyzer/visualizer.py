import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from .config import (
    LINE_PALETTE,
    LINE_STYLES,
    MODE_LABELS,
    PLATFORM_COLORS,
    PLATFORM_HATCHES,
    PROFILE_LABELS,
)

PLATFORM_LABELS = {
    "Android": "Android (Chrome)",
    "iOS": "iPhone 16 Pro (Safari)",
}

PLATFORM_EDGES = {
    "Android": "#4A3B31",
    "iOS": "#5C4D40",
}


def configure_plot_style():
    plt.rcParams["font.family"] = "serif"
    plt.rcParams["font.serif"] = ["Times New Roman", "DejaVu Serif"]
    plt.rcParams["axes.edgecolor"] = "#4A3F37"
    plt.rcParams["axes.linewidth"] = 0.85
    plt.rcParams["xtick.color"] = "#2E2620"
    plt.rcParams["ytick.color"] = "#2E2620"
    plt.rcParams["text.color"] = "#221C18"
    plt.rcParams["grid.color"] = "#D8CFC7"
    plt.rcParams["grid.linestyle"] = "--"
    plt.rcParams["grid.linewidth"] = 0.65
    plt.rcParams["hatch.color"] = "#7A6555"
    plt.rcParams["hatch.linewidth"] = 0.65


def style_axes(ax):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="y", zorder=0)
    ax.set_axisbelow(True)


def smooth_series(values, window=15):
    arr = np.array(values, dtype=float)
    if len(arr) < window:
        return arr
    kernel = np.ones(window) / window
    return np.convolve(arr, kernel, mode="same")


def plot_grouped_bars(
    sessions,
    scenarios,
    metric_key,
    ylabel,
    title,
    filename,
    out_dir,
    fmt="{:.1f}",
    unit="",
):
    platforms_present = [
        p for p in ("Android", "iOS") if any(s["platform"] == p for s in sessions.values())
    ]
    if not platforms_present:
        return None

    labels = [label for _, _, label in scenarios]
    x = np.arange(len(labels))

    series_by_platform = {}
    all_vals = []
    for platform in platforms_present:
        vals = []
        for mode, profile, _ in scenarios:
            s = sessions.get((platform, mode, profile))
            vals.append(s[metric_key] if s and s[metric_key] is not None else np.nan)
        series_by_platform[platform] = vals
        all_vals.extend(vals)

    valid_vals = [v for v in all_vals if not np.isnan(v)]
    if not valid_vals:
        return None

    fig_w = max(7.6, min(10.0, 2.2 + 1.55 * len(labels)))
    fig, ax = plt.subplots(figsize=(fig_w, 5.1), dpi=300)
    style_axes(ax)

    if len(platforms_present) == 1:
        width = 0.44
        offsets = [0.0]
    else:
        width = 0.34
        offsets = [-width / 2, width / 2]

    ymax = max(valid_vals) * 1.18
    ax.set_ylim(0, ymax)

    for platform, offset in zip(platforms_present, offsets):
        vals = series_by_platform[platform]
        bars = ax.bar(
            x + offset,
            [0 if np.isnan(v) else v for v in vals],
            width,
            label=PLATFORM_LABELS[platform],
            color=PLATFORM_COLORS[platform],
            edgecolor=PLATFORM_EDGES[platform],
            linewidth=0.9,
            hatch=PLATFORM_HATCHES[platform],
            zorder=3,
        )
        for bar, val in zip(bars, vals):
            cx = bar.get_x() + bar.get_width() / 2
            if np.isnan(val):
                ax.text(cx, ymax * 0.02, "Н/Д", ha="center", va="bottom", fontsize=9, color="#7A6E65")
            else:
                ax.text(
                    cx,
                    val + ymax * 0.018,
                    f"{fmt.format(val)}{unit}",
                    ha="center",
                    va="bottom",
                    fontsize=9.5,
                    fontweight="bold",
                    color="#221C18",
                )

    ax.set_title(title, fontsize=12.5, fontweight="bold", pad=32)
    ax.set_ylabel(ylabel, fontsize=10.5)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=9.8)
    ax.legend(
        frameon=True,
        facecolor="white",
        edgecolor="#C8BEB5",
        fontsize=9.6,
        loc="upper center",
        bbox_to_anchor=(0.5, 1.11),
        ncol=len(platforms_present),
    )

    plt.tight_layout()
    out_path = out_dir / filename
    plt.savefig(out_path, dpi=300, facecolor="white")
    plt.close(fig)
    return out_path


def plot_fps_timeline(sessions, scenarios, out_dir):
    platforms_present = [p for p in ("Android", "iOS") if any(s["platform"] == p for s in sessions.values())]
    if not platforms_present:
        return None

    fig, axes = plt.subplots(
        len(platforms_present),
        1,
        figsize=(9.2, 4.3 * len(platforms_present)),
        dpi=300,
        squeeze=False,
    )

    for idx, platform in enumerate(platforms_present):
        ax = axes[idx][0]
        style_axes(ax)
        ax.grid(axis="x", linestyle=":", color="#E2DAD2", zorder=0)
        color_idx = 0

        for mode, profile, _ in scenarios:
            s = sessions.get((platform, mode, profile))
            if not s:
                continue
            times = np.array(s["times_min"], dtype=float)
            window = max(5, min(20, len(s["fps_series"]) // 10 or 5))
            fps_smooth = smooth_series(s["fps_series"], window=window)
            label = f"{MODE_LABELS.get(mode, mode)} ({PROFILE_LABELS.get(profile, profile)})"
            ax.plot(
                times,
                fps_smooth,
                label=label,
                color=LINE_PALETTE[color_idx % len(LINE_PALETTE)],
                linestyle=LINE_STYLES[color_idx % len(LINE_STYLES)],
                linewidth=2.0,
                zorder=3,
            )
            color_idx += 1

        ax.set_title(f"Динамика частоты кадров во времени — {platform}", fontsize=12, fontweight="bold", pad=10)
        ax.set_xlabel("Время тестирования (мин)", fontsize=10.2)
        ax.set_ylabel("Частота кадров (FPS)", fontsize=10.2)
        ax.set_ylim(0, 68)
        ax.legend(loc="lower left", frameon=True, facecolor="white", edgecolor="#C8BEB5", fontsize=9.2)

    plt.tight_layout()
    out_path = out_dir / "chart_03_fps_dynamics_throttling.png"
    plt.savefig(out_path, dpi=300, facecolor="white")
    plt.close(fig)
    return out_path


def generate_all_charts(sessions, scenarios, out_dir):
    configure_plot_style()
    charts = [
        plot_grouped_bars(
            sessions,
            scenarios,
            "fps_avg",
            "Средняя частота кадров (FPS)",
            "Сравнение средней частоты кадров (FPS) в тестовых режимах",
            "chart_01_fps_comparison.png",
            out_dir,
            fmt="{:.1f}",
        ),
        plot_grouped_bars(
            sessions,
            scenarios,
            "frame_ms_avg",
            "Среднее время кадра (мс)",
            "Сравнение среднего времени рендеринга кадра в тестовых режимах",
            "chart_02_frame_time_ms.png",
            out_dir,
            fmt="{:.1f}",
            unit=" мс",
        ),
        plot_fps_timeline(sessions, scenarios, out_dir),
        plot_grouped_bars(
            sessions,
            scenarios,
            "battery_drop_pct",
            "Расход заряда батареи (%)",
            "Сравнение расхода заряда аккумулятора по режимам",
            "chart_04_battery_drop_pct.png",
            out_dir,
            fmt="{:.1f}",
            unit="%",
        ),
        plot_grouped_bars(
            sessions,
            scenarios,
            "battery_drop_mah",
            "Расход емкости аккумулятора (мАч)",
            "Оценка расхода емкости аккумулятора (мАч) по режимам",
            "chart_05_battery_drop_mah.png",
            out_dir,
            fmt="{:.0f}",
        ),
        plot_grouped_bars(
            sessions,
            scenarios,
            "draw_calls_avg",
            "Среднее число Draw Calls",
            "Нагрузка на графический конвейер (Draw Calls) по режимам",
            "chart_06_draw_calls.png",
            out_dir,
            fmt="{:.0f}",
        ),
    ]
    return [c for c in charts if c is not None]