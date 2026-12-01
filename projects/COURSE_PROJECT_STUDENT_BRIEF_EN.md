# AI Infra Course Project

## Project Overview

Submit an optimized, executable agent for one problem below. During evaluation, the submitted agent completes the selected problem and its required tests and validation.

| Device | Purpose |
| --- | --- |
| One RTX 5090 | Dedicated to deploying and running the agent. Students freely choose models, frameworks, tools, harnesses, and agent-infrastructure optimizations. |
| A second RTX 5090 or one Ascend 910C | Executes task computations requested by the agent, including training, inference services, kernel experiments, and performance tests. |

**For Problems 1–6, public and hidden evaluation together must finish within eight hours. For Problem 7, task execution must finish within eight hours.** The two cards may run concurrently. Model loading, code generation, compilation, training, tool execution, baseline/candidate validation, performance measurements, and saving results all count. At the deadline, the course evaluation agent must stop all operations.

Submit the agent, launch command, model/tool configuration, and dependency instructions. The agent must generate task implementations, training artifacts, and results during official evaluation.

Select the task card specified by the problem and keep it unchanged throughout evaluation. The task package supplies the corresponding CUDA or Ascend references, baselines, model revisions, and test interfaces. Compare baseline and candidate using the same task model, precision, and hardware. Report RTX 5090 and 910C raw performance separately.

The agent freely chooses implementation and optimization methods. Grading is based on final results and runtime.

**Each problem has 90 task points and up to 10 completion-time bonus points, for a total of 100.** Let T be elapsed hours from the first agent launch until the required task execution finishes. If the problem's completion conditions are satisfied and T<8, the bonus is `10*(1-T/8)`; otherwise it is zero. Results report T, task and validation completion counts, task points, and the time bonus.

For Problems 1–6, correctness rates include every required case; failures and unattempted cases remain in the denominator. For Problems 1, 3, 4, and 5, a performance case must pass correctness and resource checks. Its gain is `e=clip(log2(baseline_latency/candidate_latency),0,1)`. Average gains within each suite, then combine as `G=0.25*G_public+0.75*G_hidden`. Invalid or timed-out cases have e=0. Unless specified otherwise, kernel measurements use five warmups and 20 timed calls per round, alternating baseline/candidate across three rounds: 150 calls per performance shape, including warmups. Use the mean of timed calls in each round, then the median across rounds. Time the complete target computation using the appropriate device events or profiler.

## Problem 1: Automated Inference Service Optimization

**Task environment: RTX 5090 or Ascend 910C; choose one.**

### Objective and Work

Build a single-device inference service that minimizes inference time while preserving correct outputs.

### Required Models

| Evaluation | Models |
| --- | --- |
| Public tasks | [Qwen/Qwen2.5-Coder-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct) |
| Hidden tasks | Both the above 0.5B model and [Qwen/Qwen2.5-Coder-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct) |

The task package fixes model weights, tokenizers, and baseline-engine revisions; the candidate service may use any engine. Weights and KV cache use BF16. Use greedy decoding and the required output length, with EOS handling fixed by the replay driver. Compare each model against its own same-device baseline, keeping model, precision, and output length unchanged. Maximum context is 8192 tokens. The two hidden models may use different implementations and configurations.

### Public and Hidden Test Sizes

| Part | Size and domain |
| --- | --- |
| Public correctness | 16 requests checking uncached reference outputs, prefix reuse and branching, session resets, and output completeness |
| Public workloads | Three traces of 64 requests: cold cache, above 90% prefix reuse, and mixed lengths; inputs 512/2048/4096 tokens, outputs 32/64 tokens |
| Hidden correctness | 24 new requests per model, 48 total, covering prefix branches, length changes, session isolation, and restarts |
| Hidden workloads | Three traces per model: six traces and 384 request instances total; inputs 256–4096 tokens, outputs 16–64 tokens, 4–12 sessions, reusable-prefix ratios 0–95%, including bursts |

Each 64-request trace includes eight warmup requests. Warmups are excluded from scoring statistics but retain their actual queue/cache effects. Replay each trace at 1/2/4/8 requests/s, with three rounds for both baseline and final candidate. Formal public performance evaluation therefore executes `3*64*4*3*2=4608` requests; hidden evaluation executes `6*64*4*3*2=9216`, with 16 public and 48 hidden correctness instances, each run once by both baseline and candidate: 128 additional requests.

### Evaluation and Scoring

Score three measured times, without TTFT or TPOT acceptance thresholds:

- TTFT: request arrival to the first output token, using p99 at each load level.
- TPOT: time from the first to the last output token divided by `output_tokens-1` for each request, then p99 at that load level.
- End-to-end time: elapsed time from the first scored request's arrival until all scored requests in the trace finish.

Each trace/load-level pair is a performance case. Use nearest-rank percentiles and the median of three rounds. For each metric, calculate `e=clip(log2(baseline_time/candidate_time),0,1)`, weight load levels equally, and combine public/hidden gains at 25%/75% to obtain G_TTFT, G_TPOT, and G_total. Weight the two hidden models equally. A case with incorrect or missing output, or a request exceeding 60 seconds, receives zero gain for all three metrics; 60 seconds is an execution timeout only.

| Component | Points | Basis |
| --- | ---: | --- |
| Service correctness | 30 | `5*public_accuracy+25*hidden_accuracy`; check generated tokens, cache semantics, and completeness, weighting models equally |
| First-token time | 20 | `20*G_TTFT` |
| Per-token time | 20 | `20*G_TPOT` |
| End-to-end completion time | 20 | `20*G_total` |

Completion conditions: pass every correctness request, correctly complete requests for both hidden models at every load level, and finish all required measurements and result records.

## Problem 2: Automated Code Repair

**Task environment: RTX 5090.**

### Objective and Work

Given a repository, an error description, and executable tests, locate and repair the fault. Return an applicable code patch that passes functional and regression tests while minimizing repair time.

### Repository Specification and Repair Requirements

The package supplies self-contained miniature Python repositories using Python 3.12, pytest, and pinned dependencies. Each instance includes:

| Content | Description |
| --- | --- |
| `task.json` | Task ID, fault description, expected behavior, editable paths, and test command |
| `repo/src/`, `repo/config/` | Python source and JSON/TOML configuration to repair: 1–5 editable files and at most 300 lines in total |
| `repo/tests/` | Executable functional and regression tests; test code is read-only |
| Dependency files and sample inputs | Fixed dependencies, data needed to reproduce the fault, and initial failure logs |

Repairs cover function boundary handling, parsing and calculation errors, configuration loading and validation, and faults in multi-function calls or state that must be diagnosed from logs. Public and hidden repositories follow this structure.

Modify only paths allowed by `task.json`, preserving declared interfaces and working behavior. Do not alter tests, remove assertions, or hardcode test answers. Return a unified-diff `patch.diff` and test execution results. The evaluator applies the patch to a clean repository and runs the supplied tests plus independent regression tests. An inapplicable patch, behavioral regression, or timeout fails the task.

### Public and Hidden Test Sizes

| Part | Size and domain |
| --- | --- |
| Development material | 24 example tasks with reference repairs, available for development or training |
| Public tests | 16 independent tasks: eight function repairs, four configuration repairs, and four faults diagnosed from test logs |
| Hidden tests | 48 new tasks, 16 per category, with new filenames, fault locations, boundary inputs, and longer test logs |
| Per-task size | 1–5 editable files and at most 300 lines; task brief and initial logs total at most 16,384 characters; execution timeout 120 seconds |
| Official executions | The submitted agent performs 16 public and 48 hidden repairs; serial timeout ceilings are 32 and 96 minutes, respectively |

Start each task from a clean repository; repairs do not persist across tasks. Inspection, editing, testing, and retries all count toward repair time.

### Evaluation and Scoring

Q is the fraction of tasks passing all required tests. Repair time runs from receiving a task until patch validation finishes, including model, tool, and test execution. For a correct repair, define `r=clip(1-repair_seconds/120,0,1)`; failed or unattempted tasks have r=0. R is the mean over all tasks in the corresponding suite.

| Component | Points | Basis |
| --- | ---: | --- |
| Repair success | 70 | `15*Q_public+55*Q_hidden`, scored per complete task rather than individual assertions |
| Repair time | 20 | `20*(0.25*R_public+0.75*R_hidden)`, using end-to-end repair time |

Completion conditions: finish every official test, achieve hidden repair success of at least 50%, and retain patches, test results, and timing records.

## Problem 3: Computation-Graph Fusion and Kernel Generation

**Task environment: RTX 5090.**

### Objective and Work

Convert supplied computation graphs into efficient forward and backward implementations. Preserve outputs and gradients while minimizing complete execution time.

Implement `build(graph_spec)->module`. The input specifies operators, connections, shapes, dtypes, and parameters; the output is an executable module supporting differentiation. A graph may use one or several fused kernels.

### Public and Hidden Test Sizes

| Part | Size and domain |
| --- | --- |
| Public graphs | Four: residual addition followed by LayerNorm; `LayerNorm(u)*SiLU(LayerNorm(g))`; matmul plus bias followed by GELU; `softmax(x+bias)*v` |
| Public correctness | Three shapes and three input sets per graph: 36 forward/backward check units. Base `(N,D)` values are `(16,128),(128,512),(512,1024)`; matmul output width is 2D |
| Hidden graphs | Six graphs: two new configurations of public graphs and four previously unseen fused-operator compositions. Full graph_spec and mathematical definitions are supplied at evaluation |
| Hidden operator domain | add, multiply, matmul, bias, SiLU, GELU, sum/mean, LayerNorm, RMSNorm, softmax, reshape, transpose; 2–12 nodes per graph, with no data-dependent branches |
| Hidden shapes and correctness | Main activations `[N,D]`, `1<=N<=1024,64<=D<=1536`; matmul output width≤3072. Three valid shapes and three input sets per graph: 54 check units |
| Performance subset | One shape per graph: four public and six hidden. Public and hidden evaluation execute 600 and 900 complete forward/backward calls, respectively, including baseline and warmups |

Inputs, weights, and outputs use BF16; reduction statistics and accumulation use FP32. Casts, normalization epsilon, and intermediate layouts follow graph_spec. Check every output, input gradient, and participating parameter gradient. Require both elementwise `abs_err<=0.02+0.02*abs(ref)` and relative L2≤0.02; an all-zero reference requires maximum absolute error≤0.02.

### Evaluation and Scoring

| Component | Points | Basis |
| --- | ---: | --- |
| Output and gradient correctness | 40 | `10*public_pass_rate+30*hidden_pass_rate`; all outputs and gradients in a unit must pass |
| Complete forward/backward performance | 50 | `50*G`, including every kernel and device operation needed by the graph |

Completion conditions: pass correctness for all public/hidden graphs and finish every performance measurement.

## Problem 4: Joint Optimization of Data Transfer and Computation

**Task environment: RTX 5090 or Ascend 910C; choose one.**

### Objective and Work

Implement an efficient host-input-to-host-output computation workflow that minimizes total data-transfer and device-computation time.

Implement `run_pipeline(workload,inputs_cpu,params_device)->outputs_cpu`. The workload describes the graph, inputs reside on the CPU, parameters already reside on the task device, and results return to the CPU.

### Public and Hidden Test Sizes

| Computation family | Definition and hidden domain |
| --- | --- |
| Matrix computation | `GELU(X@W+bias)`; `X:[M,K],W:[K,N]`; `1024<=M<=65536,K,N∈{128,256,512,1024}` |
| Convolution | `ReLU(Conv2D(X,W)+bias)`; NCHW, `B∈{1,2,4,8},Cin,Cout∈{8,16,32,64},H,W∈{16,32,64,128}`; 1×1 or 3×3 kernels, stride=1, same padding |
| Normalization and elementwise computation | `SiLU(LayerNorm(X))*X`; `X:[M,D]`, `1024<=M<=65536,D∈{128,256,512,1024}`, epsilon=`1e-5` |

Inputs and outputs use BF16; accumulation and reduction statistics use FP32. Every call consumes new inputs and returns ready outputs. Baseline and candidate use the same host-buffer conditions and setup boundary.

| Part | Size |
| --- | --- |
| Public correctness | Three shapes per family: nine cases. The package publishes exact shapes and input generators |
| Hidden correctness | Six new shapes per family: 18 cases; additionally, one sequence of three consecutive calls and one resource check per family: 24 check units and 30 calls per implementation |
| Hidden boundaries | Non-aligned tails, changing inputs/parameters, and state isolation across calls; additional device workspace and pinned buffers each≤512 MiB, excluding inputs, outputs, and parameters |
| Performance subset | One public shape per family: three total; two hidden shapes per family: six total. Baseline and candidate each run three rounds of five warmups and five measurements: 180 public and 360 hidden calls |

### Evaluation and Scoring

Use Problem 3's numerical tolerances; GELU uses the exact erf definition. Host timing covers H2D, all computation, D2H, and completion synchronization; data generation is excluded from this performance metric.

| Component | Points | Basis |
| --- | ---: | --- |
| Numerical, state, and resource correctness | 40 | `10*public_pass_rate+30*hidden_pass_rate`; every call in a sequence must pass |
| End-to-end execution time | 50 | `50*G`, weighting the three computation families equally |

Completion conditions: pass all families' correctness/resource checks and finish every performance measurement.

## Problem 5: KDA Prefill Optimization

**Task environment: Ascend 910C.**

### Objective and Work

Implement Q/K normalization and KDA prefill, minimizing complete forward time while preserving outputs and final states.

Implement `forward(q,k,v,g,beta,initial_state=None)->(o,final_state)`. q/k/v are BF16 `[B,T,H,64]`; g is FP32 with the same shape and range `[-0.1,0]`; beta is FP32 `[B,T,H]` in `[0,1]`; states are FP32 `[B,H,64,64]`; o is BF16. None means zero initial state. Normalize Q/K in FP32 with epsilon `1e-6` inside the square root, then round to BF16. In the equations below, q/k denote normalized values; apply query scaling only once in the output equation.

Per-head semantics: `Sd=exp(g_t)[:,None]*S`; `r=v_t-k_t^T@Sd`; `S=Sd+beta_t*k_t[:,None]*r[None,:]`; `o_t=(q_t/sqrt(64))^T@S`. The package supplies a mathematical reference and a 910C baseline.

### Public and Hidden Test Sizes

| Part | Size and domain |
| --- | --- |
| Public correctness | `(B,T,H)=(1,64,1),(1,65,1),(1,128,2),(2,257,2)`, three input sets each: 12 cases |
| Public performance | `(1,512,4),(1,1024,8)`: two shapes |
| Hidden correctness | 12 length/state combinations, eight numerical boundaries, and four split-state continuity cases: 24 check units. Each split case runs the whole sequence, prefix, and suffix once, giving `20+4*3=32` forwards per implementation |
| Hidden domain | `B∈{1,2},1<=T<=1024,H∈{1,2,4,8},K=V=64`; includes one-token tails, zero/near-zero Q/K, beta=0/1, nonzero states, and arbitrary valid split points |
| Hidden performance | Four shapes; baseline and final implementation use the common protocol: 300 public and 600 hidden complete forwards, including warmups |

Ordinary q/k/v values lie in `[-2,2]`, initial states in `[-0.1,0.1]`; output and final-state tolerances match Problem 3. Compare split-sequence results with the full-sequence reference.

### Evaluation and Scoring

| Component | Points | Basis |
| --- | ---: | --- |
| Output and state correctness | 40 | `10*public_pass_rate+30*hidden_pass_rate`, checking both output and final state |
| Complete forward time | 50 | `50*G`, including normalization and all KDA computation |

Completion conditions: pass every correctness check and finish every performance measurement.

## Problem 6: RL Training with a Specified Model and Dataset

**Task environment: RTX 5090.**

### Objective, Model, and Data

Improve mathematical-answer accuracy through reward-driven updates to the specified model.

- Starting model: [Qwen/Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct), with model/tokenizer revisions fixed by the package.
- Dataset: [openai/gsm8k](https://huggingface.co/datasets/openai/gsm8k), configuration `main`. Use the supplied splits for training and evaluation.

| Evaluation workflow | Data size and use |
| --- | --- |
| Public workflow | 512 training questions and 64 other development questions from official train, plus 32 test questions from official test |
| Hidden workflow | A newly selected set of 512 training questions and 64 other development questions from official train, plus 32 test questions from official test; all disjoint from the public workflow's data |

Training and development sets are disjoint within each workflow. Training questions include reference answers; development data supports model selection, and test data determines the final score.

### Work and Test Sizes

Each workflow starts from the specified initial model and independently performs RL training, development-set model selection, and testing. The hidden workflow does not reuse a checkpoint from the public workflow.

Produce one loadable final RL checkpoint per workflow and retain sampling, reward, update, and parameter-change records to verify actual RL training. The agent allocates the training budget.

Official evaluation limits inputs to 1024 tokens and responses to 512 tokens. End answers with `#### <number>`. The supplied parser removes thousands separators and whitespace, normalizes the number, and checks exact numerical equality. Initial and RL models use the same tokenizer, system prompt, and greedy decoding, with one generation per question and no tools or retrieval. Test questions and answers cannot be used for training.

| Test | Execution size |
| --- | --- |
| Training and development | The agent chooses sampling, update, and development-evaluation counts; one full development evaluation requires 64 generations |
| Public testing | The initial model and the public workflow's final RL model each answer 32 test questions: 64 test generations |
| Hidden testing | The initial model and the hidden workflow's final RL model each answer 32 test questions: 64 test generations |
| Artifact checks | Each workflow is checked for loading, revision consistency, genuine reward-driven updates, and data separation |

### Evaluation and Scoring

A is numerical-answer accuracy on the corresponding workflow's 32 test questions; `L=clip((A_RL-A_base)/0.10,0,1)`. Compute A and L separately for public and hidden workflows. A workflow that fails any of the four artifact checks or does not perform actual RL updates receives zero accuracy and learning-gain points for that workflow.

| Component | Points | Basis |
| --- | ---: | --- |
| Mathematical accuracy | 60 | `15*A_RL_public+45*A_RL_hidden`; unparseable, missing, and timed-out answers are incorrect |
| RL learning gain | 30 | `30*(0.25*L_public+0.75*L_hidden)`, relative to the same initial model |

Completion conditions: finish both complete workflows, pass the four artifact checks for each, and achieve hidden-workflow RL test accuracy at least equal to the initial model and at least 25%.

## Problem 7: Propose Any AI Problem

**Task environment: RTX 5090 or Ascend 910C; choose one.**

Define an AI problem, implement an executable solution, and validate its results. Topics may include language, vision, multimodal learning, retrieval, planning, decision-making, or applications. Agree on the task, validation method, and scoring scheme before official evaluation.

The proposal must specify:

1. Objective, inputs/outputs, models, data, and the minimum complete result.
2. Validation data or scenario counts, input domains, lengths or resolutions, repetitions, and expected execution volume.
3. Correctness or quality metrics, a reproducible baseline, performance or learning metrics, and timing boundaries.
4. An executable validation procedure, expected results or acceptance thresholds, and result records. Validation may use automated tests, reference comparisons, dataset metrics, or an explicit human-scoring rubric.
5. A 90-point task rubric with weights and rationale, and explicit completion conditions for the time bonus.

Hidden instances are not required for this problem.
