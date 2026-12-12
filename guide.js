const repo = "https://github.com/Paint-The-Night/sistack"
const model = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF"
const runtime = "https://github.com/ggml-org/llama.cpp/tree/b5401"
const launch = `./llama.cpp/build/bin/llama-server -m model.gguf \\
  --host 127.0.0.1 --port 8787 --alias local --no-webui \\
  -c 2048 -np 1 -ngl 0 -t 2 -tb 2`
const layers = [
{
 name:"Hardware", title:"Size the machine", tags:["CPU only","8 GiB RAM","4 GiB free disk"],
 intro:"Start with a single CPU and a small model. The goal is to finish one correct tool call without paging model weights in and out of memory.",
 watch:"If swap traffic rises while tokens slow down, check the memory budget before buying a faster CPU.",
 steps:[
 ["Inventory the host","Use a fresh x86-64 Ubuntu 24.04 machine or VM with a terminal and sudo access. Two CPU cores and 8 GiB of RAM are a comfortable starting point for compiling and running this example. No GPU, driver SDK or API account is needed. Download the dependencies, source, weights and agent once. After setup, you can disconnect from the network.",`lscpu | grep -E 'Model name|Core|Thread|Architecture'
nproc
free -h
df -h "$HOME"
cat /sys/fs/cgroup/{cpu.max,memory.max} 2>/dev/null || true`],
 ["Check the limits","In a container, free may show the host’s RAM. A numeric memory.max limits the container in bytes. Divide the first number in cpu.max by the second for the CPU quota. For example, 200000 100000 gives two CPUs worth of time. The word max means no cap at that level."],
 ["Budget for the context","The weights take 469 MiB on disk. Each cached token stores a key and a value for every attention layer. This model uses 24 layers, 2 key/value heads and 64 values per head. At 2 bytes per value, that’s 12 KiB per token or 24 MiB for 2,048 tokens. Leave room for scratch buffers, the OS and the compiler. The lab lets you change these inputs."]],
 check:"You know your available RAM, free disk and CPU quota. Use one build job instead of two on a memory-constrained machine.",
 test:"Run vmstat 1 during generation in layer 7. Ignore the first line of numbers, which averages since boot. Sustained si or so means paging. Stop other workloads or shrink the model and repeat the same request.",
 ref:["Linux cgroup limits","https://docs.kernel.org/admin-guide/cgroup-v2.html"]
},
{
 name:"System software", title:"Prepare Linux", tags:["Ubuntu 24.04","Python 3.12","GNU toolchain"],
 intro:"Set up the compiler, source tree and diagnostics. Python’s standard library will handle HTTP, JSON, file access and timing.",
 watch:"A process killed during compilation may have hit a memory limit. Check the OS counters before changing the build.",
 steps:[
 ["Install the tools","Start in a Bash terminal. Package installation needs administrator privileges. Run all later steps as your regular user.",`sudo apt-get update
sudo apt-get install -y build-essential cmake git curl ca-certificates python3 procps
g++ --version
cmake --version
python3 --version`],
 ["Make a workspace","Keep the model and generated traces outside the website repository. Run all subsequent commands from this directory unless a step says otherwise.",`mkdir -p ~/si-agent
cd ~/si-agent
pwd
test -w . && echo "Workspace writable"`],
 ["Capture a baseline","Record the counters before compiling. Compare them afterward. A rising oom_kill count means the kernel killed a process. An increasing nr_throttled means the group exhausted its CPU quota during some scheduling periods.",`cat /sys/fs/cgroup/memory.events 2>/dev/null || true
cat /sys/fs/cgroup/cpu.stat 2>/dev/null || true
vmstat 1 3`]],
 check:"You have a writable workspace, a C++ compiler, CMake 3.14 or later and Python 3.10 or later.",
 test:"If apt cannot find a package, inspect the update output first. If the compiler is killed, retry layer 4 with -j 1 and check memory.events again. Build parallelism and inference threads are independent.",
 ref:["Ubuntu package management","https://documentation.ubuntu.com/server/how-to/software/package-management/"]
},
{
 name:"Compute libraries", title:"Choose the CPU kernels", tags:["GGML","SIMD","OpenMP"],
 intro:"GGML runs the tensor operations inside llama.cpp. Compile for the CPU that will serve requests so it can use the vector instructions available on that machine.",
 watch:"If adding threads stops improving token speed, test for memory bandwidth limits and CPU throttling.",
 steps:[
 ["Pin the source","Clone the MIT-licensed runtime and verify the exact revision used here. GGML ships inside the repository. This path does not require a separate training framework.",`cd ~/si-agent
git clone --depth 1 --branch b5401 https://github.com/ggml-org/llama.cpp.git
git -C llama.cpp rev-parse HEAD
test "$(git -C llama.cpp rev-parse HEAD)" = bc098c3cf0aac93e57e9bda9d95e2456acf88894 && echo "Revision matches"`],
 ["Configure the backend","GGML_NATIVE lets the compiler select instructions for the current CPU. LLAMA_CURL=OFF keeps model downloads outside the runtime. If the binary must run on another CPU, build there or configure a second build with GGML_NATIVE=OFF.",`cmake -S llama.cpp -B llama.cpp/build \\
  -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=ON -DLLAMA_CURL=OFF
grep -E 'GGML_(NATIVE|OPENMP)|CMAKE_BUILD_TYPE' llama.cpp/build/CMakeCache.txt`],
 ["Find the work","During prompt processing, many token vectors can be multiplied together. Generating one token at a time reuses the weights less efficiently and often stresses memory bandwidth. Inspect the CPU implementation and compare those two phases in layer 5.",`git -C llama.cpp grep -n 'ggml_compute_forward_mul_mat(' -- ggml/src/ggml-cpu | head`]],
 check:"CMake finishes with build files written to llama.cpp/build. The cache shows a Release build and native CPU optimization enabled.",
 test:"An illegal instruction on another machine can indicate a CPU mismatch. Reconfigure in a clean build directory on the target. Use the same model and thread count when comparing kernels.",
 ref:["GGML source",runtime+"/ggml"]
},
{
 name:"Runtime", title:"Build the inference runtime", tags:["llama.cpp","C++","MIT"],
 intro:"Compile two programs from the same source. One benchmarks the model in isolation. The other exposes it to the agent over local HTTP.",
 watch:"If isolated inference is fast but the agent is slow, measure the server and tool calls before recompiling.",
 steps:[
 ["Compile only the targets you need","Use two parallel build jobs. The first build can take several minutes. Re-running the command reuses completed object files.",`cd ~/si-agent
cmake --build llama.cpp/build --target llama-server llama-bench -j 2`],
 ["Verify the binaries","The server loads a GGUF file, allocates a context and samples tokens. The benchmark bypasses HTTP, the Python code and the tool, which gives you a baseline for the model alone.",`./llama.cpp/build/bin/llama-server --version
./llama.cpp/build/bin/llama-bench --help | head
ldd llama.cpp/build/bin/llama-server`],
 ["Keep the interface replaceable","A runtime takes token IDs, executes the model graph and returns scores for the next token. Sampling selects a token and repeats. To switch runtimes later, keep the inventory tool and rewrite only the infer function for the new chat template, schema format and timing fields."]],
 check:"Both binaries start. The server reports commit bc098c3 or its longer form, and ldd lists no missing libraries.",
 test:"If a shared library is missing, keep the build tree intact and run the binaries from build/bin. If the version is stale, verify the Git revision and rebuild in a fresh directory.",
 ref:["Build instructions",runtime+"/docs/build.md"]
},
{
 name:"Model", title:"Verify the weights", tags:["Qwen2.5 0.5B","GGUF Q4_K_M","Apache 2.0"],
 intro:"Download one open-weight instruction model. GGUF packages the quantized tensors, tokenizer and metadata in a local file you can inspect and replace.",
 watch:"Compare prompt and generation speeds separately. A smaller file can reduce memory traffic while making tool selection less accurate.",
 steps:[
 ["Fetch a pinned artifact","Use the publisher’s quantized file. Q4_K_M uses mixed precision, so multiplying parameter count by four bits is only a rough size estimate. Training the weights is outside this build.",`cd ~/si-agent
curl -fL --retry 3 -o model.gguf \\
  ${model}/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf
echo '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db  model.gguf' | sha256sum -c -`],
 ["Trace a token through the network","The tokenizer turns the formatted conversation into integer IDs. Each ID selects an embedding vector. Across 24 transformer blocks, attention mixes information from previous positions and a feed-forward network transforms each position. The final projection gives one score per vocabulary entry. With temperature zero, the sampler takes the highest-scoring allowed token. In layer 7, a grammar limits which tokens can form the next JSON field."],
 ["Benchmark the two phases","Run a 256-token prompt test and a 64-token generation test with one and two threads. Repeat three times. Keep the machine idle. The output reports tokens per second and spread. Higher is faster.",`./llama.cpp/build/bin/llama-bench -m model.gguf -ngl 0 -t 1,2 -p 256 -n 64 -r 3`],
 ["Read the rows","pp256 measures prompt processing. tg64 measures sequential generation. Compare pp to pp and tg to tg. If two threads improve only pp, try -tb 2 and -t 1 at the server. Recheck the complete task before keeping the change."]],
 check:"The checksum prints model.gguf: OK. You have pp256 and tg64 rows for each thread count. Stop if the digest differs.",
 test:"If a bigger model helps accuracy, compare correct answers per minute on the same inventory tests. Confirm the replacement’s license, prompt template, context size and GGUF support first.",
 ref:["Model card and license",model]
},
{
 name:"Inference engine", title:"Serve one request at a time", tags:["Loopback HTTP","2,048 tokens","1 slot"],
 intro:"Load the weights once and keep the process warm. The agent will use a local chat endpoint, with no hosted inference service or API key.",
 watch:"Slow first calls can reflect model loading. Repeated slow calls need a breakdown of prompt time, generation and queueing.",
 steps:[
 ["Start the server in terminal A","Keep this terminal open. The server listens only on your machine. A single slot gets the full context. Use this pinned build for local experiments with trusted inputs. Review updates before any production use.",launch],
 ["Check readiness in terminal B","Change to the same workspace. Wait until the model is ready. The health endpoint should return status ok. The alias local lets you swap files without renaming the model in Python.",`cd ~/si-agent
curl -fsS http://127.0.0.1:8787/health
curl -fsS http://127.0.0.1:8787/v1/models | python3 -m json.tool`],
 ["Inspect tokenization","Token count sets the amount of prompt work. Compare a short phrase with repeated text. The server also adds chat-template tokens when you call the chat endpoint, so this raw count will usually be lower.",`curl -fsS http://127.0.0.1:8787/tokenize \\
  -H 'Content-Type: application/json' \\
  -d '{"content":"How many bolts are in stock?"}' | python3 -m json.tool`],
 ["Measure one round trip","Ask for a tiny response. Inspect choices and timings. The server reports prompt_ms and predicted_ms for processed input and generated output. The client sees extra time for scheduling, transport and serialization.",`curl -fsS http://127.0.0.1:8787/v1/chat/completions \\
  -H 'Content-Type: application/json' \\
  -d '{"model":"local","messages":[{"role":"user","content":"Say hello."}],"temperature":0,"max_tokens":12}' | python3 -m json.tool`]],
 check:"Health is ok, the model list includes local, and the response contains assistant text and timing fields. Leave the server running for layer 7.",
 test:"A connection failure means the server may be down or listening elsewhere. Inspect terminal A. If the gap between wall time and server timings grows under load, retry with one client and watch the server slot logs.",
 ref:["Server API",runtime+"/tools/server"]
},
{
 name:"Harness", title:"Write a bounded agent", tags:["Python","JSON Schema","Read-only tool"],
 intro:"Give the model a task, validate its proposed lookup, run a local tool and feed the result back. Stop after two model calls and check the answer against the source.",
 watch:"A slow tool blocks the next call. An incorrect lookup invalidates the result even if every timing looks fast.",
 steps:[
 ["Create the inventory","In terminal B, write a tiny data source beside the agent. The model sees item names first. Only the tool reads the quantities.",`cd ~/si-agent
printf '%s\\n' '{"bolts": 42, "nuts": 17, "washers": 63}' > inventory.json`],
 ["Build the control loop","Download the complete Python file or expand the source below and save it as agent.py. It uses only the standard library. Review the code before running it.",`curl -fL https://raw.githubusercontent.com/Paint-The-Night/sistack/main/agent.py -o agent.py
cat agent.py`],
 ["Follow a request","First, infer constrains the model to a JSON item from an allowlist. The harness checks it against the requested item. Next, lookup reads one fixed file. A second inference turns the observation into a count. The harness rejects an incomplete answer, a wrong type or a wrong count. This exercise deliberately limits the model to one tool and three tasks."],
 ["Test correctness before speed","Run all three items. Change the bolts count in inventory.json and ask again. The response should follow the file. If a check fails, inspect the selected item or returned count and try a more capable compatible model.",`python3 agent.py bolts
python3 agent.py nuts
python3 agent.py washers`],
 ["Let the model choose the item","Try a question in your own words. With --ask the model chooses the argument for lookup. It must select one of three item names. The code verifies the returned count, but only you can tell whether the item fits the question. An unrelated question can still force a bad selection. A useful extension is to add a fourth choice, clarify, and stop before the tool when the model chooses it.",`python3 agent.py --ask "How many washers are left in the bin?"`],
 ["Capture a trace and inject a delay","Collect five runs per file. Each run includes two model calls and one lookup. Add two seconds to the lookup only, then load each JSON file in the lab. The tool row should grow by about 2,000 ms. Stop the server with Ctrl+C in terminal A when finished.",`python3 agent.py bolts --runs 5 --out trace.json
python3 agent.py bolts --runs 5 --delay-ms 2000 --out slow.json`]],
 check:"With the original inventory you get 42, 17 and 63. Both trace files contain five successful runs and no prompt text.",
 test:"If the tool dominates, time the underlying read separately before caching. For this exact task a direct database lookup is cheaper. The two model calls exist to demonstrate a measurable feedback loop.",
 ref:["Agent source",repo+"/blob/main/agent.py"]
}]
