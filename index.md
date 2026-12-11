---
layout: default
title: AI Infrastructure
description: A hands-on Machine Learning Systems course on GPU/NPU architecture, accelerator programming, distributed training, LLM inference, and agentic AI systems development.
---

<section class="course-hero">
  <div class="wrap">
    <p class="eyebrow">Machine Learning Systems · Fall 2026</p>
    <h1>AI Infrastructure</h1>
    <p class="lead slogan">Not every student will become a great AI infrastructure architect, but a great architect can emerge from any student.</p>
    <div class="course-meta" aria-label="Course information">
      <span><strong>Instructors</strong> Professor Congliang Chen, Li Shang, and Yuedong Xu</span>
      <span><strong>Term</strong> Term 1, AY 2026–2027</span>
      <span><strong>Format</strong> Build what you use, and use what you build</span>
    </div>
  </div>
</section>

<div class="course-content wrap" markdown="1">

## Final project announced {#final-project}

Prof. Chen has announced the final course project. Choose one of six industry research topics or propose your own. For a self-proposed topic, email Professor Chen and cc Professors Xu and Shang by **Friday, 4 December**, and obtain written approval from the instructors. Leaderboards for the six industry topics will go live on **5–6 December**. [Poster presentations](/projects/#course-project-posters) take place on **Tuesday, 15 December**. Submit your project by **6:30 pm on 16 December**.

[Read the final project requirements and download the materials](/projects/).

## Course overview {#overview}

AI Infrastructure (also known as Machine Learning Systems) examines how algorithms, systems software, and hardware are co-designed to make AI workloads efficient, scalable, and reliable. The course covers the full stack: GPU and NPU architecture, memory hierarchies, communication systems, accelerator programming, compilers and runtimes, large model (LM) distributed training and inference.

The course is hands-on and engineering-driven. Lectures establish architectural and systems foundations; in-class hackathons then ask students to build, profile, debug, and optimize components used in modern training and inference systems. Emphasis is placed on quantitative reasoning, reproducible measurement, and iterative system improvement.

A recurring theme is agentic AI for systems development. Students will explore multi-agent workflows for accelerator profiling, kernel generation and optimization, experiment management, and training and inference infrastructure. The goal is to understand both what these workflows can automate and how their outputs should be evaluated and verified.

The [final course project](/projects/) offers six industry research topics and a self-proposed option. The project page provides the hardware requirements, evaluation rules, scoring criteria, and deadlines.

We believe the future of AI infrastructure development should not be limited to a small number of highly specialized engineers inside large organizations. By combining systems thinking, engineering practice, and agentic methods, students will learn to build and optimize sophisticated AI systems while developing the judgment needed to validate correctness, performance, and reliability.

### Prerequisites

Recommended preparation includes computer architecture, operating systems, machine learning, and compiler fundamentals. Basic programming proficiency is expected; prior GPU or NPU programming experience is helpful but not required.

## Learning outcomes {#outcomes}

By the end of the course, students will be able to:

1. **Explain the architectural foundations of modern AI infrastructure.** Analyze how AI workloads interact with accelerators, memory hierarchies, interconnects, compilers, runtimes, distributed training frameworks, and inference systems.
2. **Develop practical optimization skills.** Implement, profile, debug, and optimize accelerator kernels and system components across computation, memory, communication, training, and inference workloads.
3. **Apply systems thinking and hardware–software co-design.** Identify bottlenecks across the stack and translate high-level algorithmic requirements into efficient implementations under real engineering constraints.
4. **Build and evaluate agentic systems-development workflows.** Use LLM-based agents for profiling, analysis, kernel generation, debugging, experiment management, and optimization while verifying correctness and performance.
5. **Work across emerging AI-computing ecosystems.** Adapt tools and methods to GPU, NPU, and domestic accelerator platforms and address practical portability, deployment, and optimization challenges.
6. **Design next-generation intelligent computing systems.** Integrate system expertise, empirical evidence, and agentic methods to propose and evaluate new infrastructure designs independently.

## Tentative schedule {#schedule}

| Week | Theme | Format | Topic |
|:---:|---|---|---|
| 1 | Introduction | Lecture | [The Intellectual Map of AI Infrastructure](/lectures/MLSys-Lecture-1-online.pdf) |
| 2 | GPU/NPU Architecture | Lecture | GPU Architecture<br>**Lecture slides:** [Part 1](/lectures/week-02/MLSys-Lecture-2-GPU1-online.pdf) · [Part 2](/lectures/week-02/MLSys-Lecture-2-GPU2-online.pdf)<br>**Supplemental readings:** [Buck (2004)](/lectures/week-02/Buck-2004.pdf) · [Buck (2015)](/lectures/week-02/Buck-2015.pdf) |
| 3 | GPU/NPU Architecture | Lecture | NPU Architecture<br>**Lecture slides:** [AI Infrastructure Summary](/lectures/week-03/AI_Infrastructure_Summary.pdf) · [Systolic Arrays](/lectures/week-03/Systolic_Arrays.pdf) · [OpenAI Jalapeño](/lectures/week-03/OpenAI_Jalapeno.pdf) · [Google TPU](/lectures/week-03/Google_TPU.pdf) · [Ascend NPU](/lectures/week-03/Ascend_AI_Processor_Development_v1.3_20260929.pdf) |
| 4 | CUDA Programming and Optimization | Lecture | CUDA Programming and Optimization<br>**Lecture slides:** [Part 1](/lectures/week-04/CUDA_Compiler_Lectures_1.pdf) · [Part 2](/lectures/week-04/CUDA_Compiler_Lectures_2.pdf) |
| 5 | NPU Kernel Development | In-class Hackathon | [Agentic NPU Kernel Development and Optimization, including FlashAttention](/hackathon/1/) |
| 6 | AI Software Stack | Lecture | [The AI Software Stack as an Optimization Problem](/lectures/week-06/Lecture6_AI_Software_Stack_as_Optimization.pdf) |
| 7 | LLM Training | Lecture | [LLM Parallel Training](/lectures/week-07/Lecture7-LLM-Parallel-Training-1027.pdf) |
| 8 | LLM Training | Lecture | [Advanced Topics in Large-scale LLM Training Systems](/lectures/week-08/Lecture8-LLM-Parallel-Training-PartB.pdf) |
| 9 | LLM Training | In-class Hackathon | [Decentralized Reinforcement Learning over the Internet](/hackathon/2/) |
| 10 | LLM Inference | Lecture | [LLM Inference Systems A–Z: Performance Optimization](/lectures/week-10/Lecture10_Inference_Optimization.pdf) |
| 11 | LLM Inference | In-class Hackathon | Agentic LLM-inference Infrastructure Development and Optimization |
| 12 | Agentic Workloads | Lecture | [Agentic Systems](/lectures/week-12/Agentic_Systems_Lecture.pdf) |
| 13 | Course Review | Lecture | [From One GPU to Ten Thousand Cards](/lectures/week-13/From_One_GPU_to_Ten_Thousand_Cards.pdf) |
| 14 | Course Final Project | Poster Day | [Final Course Project: poster session and submission](/projects/) |

## Assessment {#assessment}

Assessment emphasizes engineering ability, quantitative evidence, reproducibility, and clear technical communication.

| Component | Weight | Primary evidence |
|---|:---:|---|
| In-class hackathons / homework / quizzes | 50% | Correct solutions and implementations, quantitative evidence, engineering logs, and concise reflections |
| Course project | 50% | System design, measured improvement over a baseline, reproducibility package, final report, and demonstration |

> **To be finalized:** submission rules, late-work policy, and individual/team contribution requirements will be confirmed before the course begins.

## Readings and tools {#resources}

The course does not rely on a single required textbook. Readings will be drawn from research papers, architecture and programming manuals, compiler and runtime documentation, technical reports, and instructor notes.

- **Core tools:** Git, Python, PyTorch, accelerator programming toolchains, profilers, and experiment-tracking utilities.
- **Compute access:** environment setup, submission channels, and platform-specific instructions will be announced before the relevant labs.
- **Course materials:** announcements and required readings will be published here at **mlsys.github.io**.

## Course expectations

**AI and automation tools.** Their use is expected when appropriate, but students remain responsible for correctness, safety, and performance claims. Submissions should disclose material tool use and preserve the prompts, configurations, generated artifacts, and validation evidence needed to reproduce the work.

**Teamwork and attribution.** Collaboration may be permitted for hackathons and the semester project. Each submission must identify contributors, external sources, reused code, and individual responsibilities.

**Reproducible and responsible computing.** Students should retain code, configurations, environment details, experiment logs, and baselines. Credentials, restricted data, and shared computing resources must be handled according to institutional and platform policies.

<p class="closing-note">The schedule is tentative and may change in response to platform availability, project partnerships, and developments in the field.</p>

</div>
