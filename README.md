# ISTA Cyber Academy — Website

A web version of the supplied French cybersecurity training app. It includes 41 ISTA labs, 14 thematic QCM series, four 40-question mock exams, and 84 certification labs across CompTIA Security+, Cisco Cybersecurity, and INE eJPT.

## Run locally

Install [Bun](https://bun.sh/) and run:

```sh
bun install
bun run dev
```

Open the local address printed by the development server.

## Verify or build

```sh
bun run test -- --maxWorkers=2
bun run build
```

## Progress and data

Training content is bundled in `src/data/academy.json`; no learner account or external service is required for the training flow. Learner progress is stored in the current browser and does not sync across devices. The supplied Flutter archive did not include existing on-device progress, so the website starts with a fresh browser profile.

The interface and course content remain in French to match the original academy. Terminal, GUI/SOC, and attack-lab interactions are simulations and do not send commands or traffic to real systems. Offline reload caching is not included.
