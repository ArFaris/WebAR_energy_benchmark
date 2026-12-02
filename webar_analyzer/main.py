import argparse
from pathlib import Path

from analyzer import (
    generate_all_charts,
    get_ordered_scenarios,
    load_all_sessions,
    save_summary_csv,
    save_text_report,
)
from analyzer.config import OUTPUT_DIR_NAME


def parse_args():
    parser = argparse.ArgumentParser(
        description="Analyze WebAR telemetry JSON logs and generate charts."
    )
    parser.add_argument(
        "--android",
        type=Path,
        default=None,
        help="Absolute or relative path to folder with Android JSON logs",
    )
    parser.add_argument(
        "--ios",
        type=Path,
        default=None,
        help="Absolute or relative path to folder with iOS JSON logs",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path.cwd() / OUTPUT_DIR_NAME,
        help="Output directory for CSV, report and charts",
    )
    return parser.parse_args()


def main():
    args = parse_args()

    if args.android is None and args.ios is None:
        print("No input directories provided. Pass --android and/or --ios.")
        return

    android_dir = args.android.expanduser().resolve() if args.android else None
    ios_dir = args.ios.expanduser().resolve() if args.ios else None
    out_dir = args.out.expanduser().resolve()

    sessions = load_all_sessions(android_dir, ios_dir)

    if not sessions:
        print("No valid JSON session files found for analysis.")
        return

    out_dir.mkdir(parents=True, exist_ok=True)
    scenarios = get_ordered_scenarios(sessions)

    generated = [
        save_summary_csv(sessions, scenarios, out_dir),
        save_text_report(sessions, scenarios, out_dir),
    ]
    generated.extend(generate_all_charts(sessions, scenarios, out_dir))

    print(f"Sessions processed: {len(sessions)}")
    print(f"Results saved to: {out_dir}")
    for path in generated:
        print(f"  - {path.name}")


if __name__ == "__main__":
    main()