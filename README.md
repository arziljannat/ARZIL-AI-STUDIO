# ARZIL AI STUDIO

A personal, zero-subscription movie-planning workspace. The first milestone is a browser-based storyboard editor that saves projects locally and exports a scene plan.

## Current status — v0.1.0

- Story prompt editor
- Editable multi-scene storyboard
- Scene duration controls and project duration total
- Browser local-storage persistence
- Storyboard text export

**Important:** This version does not generate AI video or export MP4 yet. Actual AI video inference requires compute resources; this project will not claim unlimited free AI generation. The planned pipeline separates local editing/assembly from optional AI model providers.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Roadmap

1. Storyboard and project management
2. Media/reference-image support
3. Local voice and audio workflow
4. FFmpeg-based video assembly
5. Optional AI video model/provider integrations
6. Electron desktop packaging

## License

MIT
