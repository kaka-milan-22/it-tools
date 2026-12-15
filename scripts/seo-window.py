"""Summarize full GSC Web chart windows locally. Never read queries or credentials."""
import argparse
import csv
from datetime import date, timedelta
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("chart", type=Path, help="English GSC Chart.csv with finalized daily data")
parser.add_argument("--start", type=date.fromisoformat, default=date(2026, 12, 16))
parser.add_argument("--days", type=int, choices=(7, 14, 30), required=True)
parser.add_argument("--owner-clicks", type=int, help="Confirmed operator clicks for this window")
args = parser.parse_args()
if args.chart.suffix.lower() != ".csv":
    parser.error("Expected a CSV export")
end = args.start + timedelta(days=args.days - 1)
days = {}
with args.chart.open(encoding="utf-8-sig", newline="") as stream:
    reader = csv.DictReader(stream)
    if not {"Date", "Impressions", "Clicks", "Position"} <= set(reader.fieldnames or []):
        parser.error("Expected English daily chart columns with Position enabled")
    for row in reader:
        day = date.fromisoformat(row["Date"])
        if args.start <= day <= end:
            if day in days:
                parser.error(f"Duplicate day {day}")
            impressions = int(row["Impressions"].replace(",", ""))
            clicks = int(row["Clicks"].replace(",", ""))
            position = float(row["Position"]) if impressions else 0
            days[day] = (impressions, clicks, position)
if len(days) != args.days:
    parser.error(f"Incomplete window {args.start} to {end}. Found {len(days)} days")
total = sum(i for i, _, _ in days.values())
clicks = sum(c for _, c, _ in days.values())
if args.owner_clicks is not None and not 0 <= args.owner_clicks <= clicks:
    parser.error("Owner clicks must be between zero and total clicks")
print(f"{args.start} to {end} | Impressions {total} ({total/args.days:.2f}/day) | Clicks {clicks}")
if total:
    position = sum(i * p for i, _, p in days.values()) / total
    print(f"CTR {clicks/total:.2%} | Approx. impression-weighted position {position:.2f}")
if args.owner_clicks is not None and total:
    adjusted = clicks - args.owner_clicks
    print(f"After confirmed exclusions {adjusted/args.days:.2f} clicks/day | CTR {adjusted/total:.2%}")
