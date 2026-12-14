# Token Launch Radar

A deterministic, high-performance DeFi intelligence radar tracking protocols prior to token launch. Built for the make.fun competition.

## Overview
- **Sealed Snapshot Processing**: Evaluates DefiLlama protocol datasets offline without network dependencies.
- **Implied Valuation Engine**: Models expected market launch capitalizations using TVL multipliers, 7-day growth momentum, and category risk weights.
- **Airdrop Farming Playbooks**: Actionable step-by-step guides for each protocol to optimize retroactive eligibility.
- **Static Dashboard**: Fast, self-contained dashboard with protocol detail drawers and category filtering.

## Architecture
- `main.ts`: Core processing engine and deterministic board ranking.
- `dashboard/`: Static web UI rendering 100% offline.
- `vendor/`: Scoring and dossier generation helpers.
- `screenshots/`: Visual proofs of board, detail drawer, and filtered views.

## License
MIT License - Open Source.
