#!/usr/bin/env python3
"""Summarize what the agents of a Claude Code session used.

Usage: analyze_journals.py <subagents-directory> [--since ISO-TIME] [--json]

Reads agent-*.jsonl and agent-*.meta.json. Prints numbers, agent types and
descriptions, never message content. Changes nothing and needs only Python 3.8+.
"""
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

TOKENS = {
    "input": "input_tokens",
    "output": "output_tokens",
    "cache_read": "cache_read_input_tokens",
    "cache_write": "cache_creation_input_tokens",
}


def parse_time(value):
    time = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return time if time.tzinfo else time.replace(tzinfo=timezone.utc)


def read_agent(path):
    try:
        meta = json.loads(path.with_suffix(".meta.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        meta = {}
    usage, models, tools, times = {}, set(), set(), []
    with path.open(encoding="utf-8") as lines:
        for line in lines:
            try:
                entry = json.loads(line)
            except ValueError:
                continue  # The last line of a running agent can be incomplete.
            if not isinstance(entry, dict):
                continue
            if entry.get("timestamp"):
                times.append(parse_time(entry["timestamp"]))
            message = entry.get("message")
            if entry.get("type") != "assistant" or not isinstance(message, dict):
                continue
            # One message is written as several lines that repeat its usage.
            # Keep the last one, so that tokens aren't counted twice.
            if message.get("usage"):
                usage[message.get("id") or entry.get("uuid")] = message["usage"]
            if message.get("model"):
                models.add(message["model"])
            for block in message.get("content") or []:
                if isinstance(block, dict) and block.get("type") == "tool_use":
                    tools.add(block.get("id"))
    if not times:
        return None
    return {
        "agent": meta.get("agentType") or path.stem,
        "description": meta.get("description") or "",
        "depth": meta.get("spawnDepth") or 1,
        "models": sorted(models),
        "start": min(times),
        "end": max(times),
        "tool_calls": len(tools),
        **{name: sum(u.get(key) or 0 for u in usage.values()) for name, key in TOKENS.items()},
    }


def cache_share(row):
    total = row["input"] + row["cache_read"] + row["cache_write"]
    return round(row["cache_read"] / total, 3) if total else 0.0


def busy_seconds(agents):
    """Time during which at least one agent was active."""
    total, current_end = 0.0, None
    for agent in agents:
        start = agent["start"] if current_end is None else max(agent["start"], current_end)
        if agent["end"] > start:
            total += (agent["end"] - start).total_seconds()
        current_end = agent["end"] if current_end is None else max(current_end, agent["end"])
    return total


def summarize(agents):
    agents.sort(key=lambda agent: agent["start"])
    for agent in agents:
        agent["seconds"] = round((agent["end"] - agent["start"]).total_seconds(), 1)
        agent["cache_share"] = cache_share(agent)
    total = {name: sum(agent[name] for agent in agents) for name in [*TOKENS, "tool_calls"]}
    busy = busy_seconds(agents)
    total.update(
        agents=len(agents),
        nested_agents=sum(agent["depth"] > 1 for agent in agents),
        cache_share=cache_share(total),
        busy_seconds=round(busy, 1),
        parallelism=round(sum(agent["seconds"] for agent in agents) / busy, 2) if busy else None,
    )
    return {"agents": agents, "total": total}


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("directory", type=Path)
    parser.add_argument("--since", type=parse_time, help="skip agents started earlier")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    agents = [agent for path in args.directory.expanduser().glob("agent-*.jsonl") if (agent := read_agent(path))]
    if args.since:
        agents = [agent for agent in agents if agent["start"] >= args.since]
    if not agents:
        sys.exit(f"No agent journals found in {args.directory}")

    report = summarize(agents)
    if args.json:
        print(json.dumps(report, indent=2, default=lambda value: value.isoformat()))
        return
    print("| Agent | Task | Start | Seconds | Input | Output | Cache read | Cache write | Cache share | Tools |")
    print("| :- | :- | :- | -: | -: | -: | -: | -: | -: | -: |")
    for row in report["agents"]:
        task = row["description"].replace("|", "/").replace("\n", " ")
        print(
            f"| {'↳ ' * (row['depth'] - 1)}{row['agent']} | {task} | {row['start']:%H:%M:%S} | {row['seconds']} "
            f"| {row['input']} | {row['output']} | {row['cache_read']} | {row['cache_write']} "
            f"| {row['cache_share']:.0%} | {row['tool_calls']} |"
        )
    print()
    for name, value in report["total"].items():
        print(f"{name}: {value}")


if __name__ == "__main__":
    main()
