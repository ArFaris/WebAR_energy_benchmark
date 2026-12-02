import csv

from .config import MODE_LABELS, PROFILE_LABELS


def save_summary_csv(sessions, scenarios, out_dir):
    csv_path = out_dir / "summary_table.csv"
    headers = [
        "Платформа",
        "Режим",
        "Профиль",
        "Файл",
        "Длительность (мин)",
        "Ср. FPS",
        "Мин. FPS",
        "Стабильность FPS (SD)",
        "Падение FPS к концу (%)",
        "Ср. время кадра (мс)",
        "Ср. JS (мс)",
        "Draw Calls",
        "Треугольники",
        "Расход батареи (%)",
        "Расход батареи (мАч)",
        "Источник батареи",
    ]
    with open(csv_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f, delimiter=";")
        writer.writerow(headers)
        for mode, profile, _ in scenarios:
            for platform in ("Android", "iOS"):
                s = sessions.get((platform, mode, profile))
                if not s:
                    writer.writerow([
                        platform,
                        MODE_LABELS.get(mode, mode),
                        PROFILE_LABELS.get(profile, profile),
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                        "Н/Д",
                    ])
                    continue
                writer.writerow([
                    platform,
                    MODE_LABELS.get(mode, mode),
                    PROFILE_LABELS.get(profile, profile),
                    s["file"],
                    f"{s['duration_min']:.1f}",
                    f"{s['fps_avg']:.1f}",
                    f"{s['fps_min']:.1f}",
                    f"{s['fps_std']:.2f}",
                    f"{s['throttling_drop_pct']:.1f}",
                    f"{s['frame_ms_avg']:.1f}" if s["frame_ms_avg"] is not None else "Н/Д",
                    f"{s['js_ms_avg']:.2f}" if s["js_ms_avg"] is not None else "Н/Д",
                    f"{s['draw_calls_avg']:.0f}" if s["draw_calls_avg"] is not None else "Н/Д",
                    f"{s['triangles_avg']:.0f}" if s["triangles_avg"] is not None else "Н/Д",
                    f"{s['battery_drop_pct']:.1f}" if s["battery_drop_pct"] is not None else "Н/Д",
                    f"{s['battery_drop_mah']:.0f}" if s["battery_drop_mah"] is not None else "Н/Д",
                    s["battery_source"],
                ])
    return csv_path


def save_text_report(sessions, scenarios, out_dir):
    report_path = out_dir / "analytics_report.txt"
    lines = []
    lines.append("АНАЛИТИЧЕСКАЯ СВОДКА ПО РЕЗУЛЬТАТАМ ТЕСТИРОВАНИЯ WEBAR")
    lines.append("=" * 68)
    lines.append("")

    for mode, profile, _ in scenarios:
        title = f"{MODE_LABELS.get(mode, mode)} — {PROFILE_LABELS.get(profile, profile)}"
        lines.append(title)
        lines.append("-" * len(title))
        for platform in ("Android", "iOS"):
            s = sessions.get((platform, mode, profile))
            if not s:
                lines.append(f"  {platform}: Н/Д (нет данных)")
                continue
            bat_str = (
                f"{s['battery_drop_pct']:.1f}% ({s['battery_drop_mah']:.0f} мАч, {s['battery_source']})"
                if s["battery_drop_pct"] is not None
                else "Н/Д"
            )
            frame_str = f"{s['frame_ms_avg']:.1f} мс" if s["frame_ms_avg"] is not None else "Н/Д"
            js_str = f"{s['js_ms_avg']:.2f} мс" if s["js_ms_avg"] is not None else "Н/Д"
            dc_str = f"{s['draw_calls_avg']:.0f}" if s["draw_calls_avg"] is not None else "Н/Д"
            lines.append(
                f"  {platform} ({s['file']}, {s['duration_min']:.1f} мин): "
                f"FPS ср.={s['fps_avg']:.1f} (SD={s['fps_std']:.2f}, p5={s['fps_p5']:.1f}), "
                f"просадка FPS={s['throttling_drop_pct']:+.1f}%, "
                f"кадр={frame_str}, JS={js_str}, DrawCalls={dc_str}, батарея={bat_str}"
            )
        lines.append("")

    for platform in ("Android", "iOS"):
        plat_sessions = [s for s in sessions.values() if s["platform"] == platform]
        if not plat_sessions:
            continue
        best_fps = max(plat_sessions, key=lambda x: x["fps_avg"])
        worst_throttle = max(plat_sessions, key=lambda x: x["throttling_drop_pct"])
        lines.append(f"Ключевые наблюдения ({platform}):")
        lines.append(
            f"  Наивысший средний FPS: {MODE_LABELS.get(best_fps['mode'], best_fps['mode'])} "
            f"({PROFILE_LABELS.get(best_fps['profile'], best_fps['profile'])}) — {best_fps['fps_avg']:.1f} FPS"
        )
        lines.append(
            f"  Наибольшая просадка FPS к концу теста: "
            f"{MODE_LABELS.get(worst_throttle['mode'], worst_throttle['mode'])} "
            f"({PROFILE_LABELS.get(worst_throttle['profile'], worst_throttle['profile'])}) — "
            f"{worst_throttle['throttling_drop_pct']:.1f}%"
        )
        bat_sessions = [s for s in plat_sessions if s["battery_drop_pct"] is not None]
        if bat_sessions:
            most_eco = min(bat_sessions, key=lambda x: x["battery_drop_pct"])
            lines.append(
                f"  Минимальный расход батареи: "
                f"{MODE_LABELS.get(most_eco['mode'], most_eco['mode'])} "
                f"({PROFILE_LABELS.get(most_eco['profile'], most_eco['profile'])}) — "
                f"{most_eco['battery_drop_pct']:.1f}% ({most_eco['battery_drop_mah']:.0f} мАч)"
            )
        lines.append("")

    report_path.write_text("\n".join(lines), encoding="utf-8")
    return report_path
