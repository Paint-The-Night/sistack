# SI Stack

[Build the agent](https://sistack.garyperrigo.com/) · [Inspect a trace](https://sistack.garyperrigo.com/#lab)

A reproducible CPU inference and agent lab. This repository contains the static guide, a Python inventory agent, a small local data file and two measured example traces. The guide covers installation starting with Ubuntu 24.04. The site works without an account.

## Run the site locally

Clone or download this directory and run the following command from its root.

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000/ in a browser. Serve over HTTP so the browser can load the source and examples. The lab reads imported files in the browser only.

## Run the agent

Complete layers 1–6 first. Keep llama-server running on loopback port 8787. Copy agent.py and inventory.json together into your workspace. Then run

    python3 agent.py bolts
    python3 agent.py nuts
    python3 agent.py washers
    python3 agent.py --ask "How many washers are left in the bin?"
    python3 agent.py bolts --runs 5 --out trace.json
    python3 agent.py bolts --runs 5 --delay-ms 2000 --out delay.json

The fixture counts are 42, 17 and 63. The named tests check both routing and quantity. Free-form questions force a choice among three items and only verify the quantity for the chosen item. Never treat model output as an executable instruction. The only tool reads a fixed local file.

The server is for a trusted local experiment. Model weights and runtime binaries are separate downloads. After installation, neither Python nor the runtime needs an external service. To switch providers, replace infer() and preserve the two-call timing contract. The JSON schema and timings are specific to the example runtime.

## Traces

Each v1 file has a runs array with 1–30 entries. Each entry has wall_ms, tool_ms and two sequential calls with prompt_ms, predicted_ms, prompt_n and predicted_n. The residual is wall time minus the two server timings for both calls and the tool duration. No prompts are stored. The files describe successful tasks only. Track errors separately when comparing models.

sample.json and slow.json were measured with a CPU quota of two, llama.cpp b5401, Qwen2.5-0.5B-Instruct Q4_K_M, two threads, a 2048-token context and one slot. The slow example includes an intentional two-second delay. These are illustrative task measurements, not universal performance targets.

The project code is MIT licensed. llama.cpp has its own MIT license. The chosen Qwen weights are Apache-2.0 licensed and are not distributed here.
