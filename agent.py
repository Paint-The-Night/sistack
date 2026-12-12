"""A two-call, local inventory agent. Python 3.10+ and llama-server, no SDK."""
import argparse
import json
from pathlib import Path
from time import perf_counter, sleep
from urllib.request import Request, ProxyHandler, build_opener

URL = "http://127.0.0.1:8787/v1/chat/completions"
HTTP = build_opener(ProxyHandler({}))  # never proxy local requests
ITEMS = ("bolts", "nuts", "washers")


def clock():
    return perf_counter() * 1000


def infer(messages, field, spec):
    schema = {"type": "object", "properties": {field: spec},
              "required": [field], "additionalProperties": False}
    payload = {"model": "local", "messages": messages, "max_tokens": 48,
               "temperature": 0, "cache_prompt": False,
               "response_format": {"type": "json_object", "schema": schema}}
    request = Request(URL, json.dumps(payload).encode(),
                      {"Content-Type": "application/json"})
    with HTTP.open(request, timeout=120) as response:
        data = json.load(response)
    choice = data["choices"][0]
    if choice["finish_reason"] != "stop":
        raise ValueError("Incomplete response. Check context and token limits.")
    raw = choice["message"]["content"]
    value = json.loads(raw)
    if not isinstance(value, dict) or set(value) != {field}:
        raise ValueError("Unexpected response shape")
    messages.append({"role": "assistant", "content": raw})
    t = data["timings"]
    stats = {k: t[k] for k in ("prompt_n", "prompt_ms", "predicted_n", "predicted_ms")}
    return value[field], stats


def lookup(item, delay):
    # Only this fixed file can be read. Model output is never a path or command.
    if item not in ITEMS:
        raise ValueError("Unknown item")
    sleep(delay / 1000)
    stock = json.loads(Path(__file__).with_name("inventory.json").read_text())
    count = stock[item]
    if type(count) is not int or not 0 <= count <= 999999:
        raise ValueError("Invalid inventory count")
    return count


def run(item, delay, question=None):
    start = clock()
    task = question or f"How many {item} are in stock?"
    messages = [
        {"role": "system", "content": "Select the requested item for an inventory lookup. Return JSON."},
        {"role": "user", "content": f"{task} Return the item name in the item field."}]
    selected, first = infer(messages, "item", {"type": "string", "enum": list(ITEMS)})
    if not question and selected != item:
        raise ValueError(f"Routing error: expected {item}, received {selected!r}")
    before = clock()
    count = lookup(selected, delay)
    tool_ms = clock() - before
    messages.append({"role": "user", "content":
                     f"Lookup result: {selected} = {count}. Return the quantity as an integer in the count field."})
    answer, second = infer(messages, "count", {"type": "integer"})
    if type(answer) is not int or answer != count:
        raise ValueError(f"Answer mismatch: expected {count}, received {answer!r}")
    return selected, answer, {"calls": [first, second], "tool_ms": tool_ms, "wall_ms": clock() - start}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    task = parser.add_mutually_exclusive_group()
    task.add_argument("item", choices=ITEMS, nargs="?")
    task.add_argument("--ask", help="a question about one inventory item")
    parser.add_argument("--runs", type=int, choices=range(1, 31), default=1)
    parser.add_argument("--delay-ms", type=int, default=0, help="simulate a slow lookup")
    parser.add_argument("--out", type=Path, default=Path("trace.json"))
    args = parser.parse_args()
    if not 0 <= args.delay_ms <= 10000:
        parser.error("delay must be 0–10000 ms")
    if args.out.suffix != ".json" or args.out.resolve() == Path(__file__).with_name("inventory.json").resolve():
        parser.error("use a separate .json trace file")
    if args.ask is not None and not 1 <= len(args.ask.strip()) <= 200:
        parser.error("ask a question of up to 200 characters")
    runs = []
    for _ in range(args.runs):
        selected, result, timing = run(args.item or "bolts", args.delay_ms, args.ask)
        runs.append(timing)
        print(f"{selected}: {result} | {timing['wall_ms']:.1f} ms")
    args.out.write_text(json.dumps({"version": 1, "runs": runs}, indent=2) + "\n")
    print("Saved", args.out)
