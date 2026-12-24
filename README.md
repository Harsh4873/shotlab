# ShotLab

ShotLab is a phone-first basketball form lab. It runs MediaPipe Pose Landmarker in the browser, turns 33 body landmarks into repeatable movement metrics, and builds a personal make-versus-miss baseline over time.

Live app: [https://harsh.bet/shotlab/](https://harsh.bet/shotlab/)

The app is deliberately local-first: pose inference and metric calculation happen on the device. Firebase is an optional sync layer for shot summaries and, when Cloud Storage is enabled, original clips.

## What it does

- Reads a one-shot clip from a phone, in the browser, with MediaPipe Pose Landmarker.
- Finds the load, the upward motion, the release, the jump peak and the landing, and lets the player correct the release frame.
- Measures release elbow, knee angle at the load, hip angle, torso lean, shoulder tilt, base width, jump drift, landing width, landing drift and release timing.
- Marks each shot made or missed, compares a rep against the player's own makes, and names the strongest make/miss difference once there are enough shots.
- Saves shots and optional clips to IndexedDB, syncs summaries across a player's devices with Google sign-in, and installs as a PWA.

## What it cannot do

One phone gives a 2D view, so ShotLab is useful for repeatable angles and relative movement, not laboratory motion capture.

- Release is estimated from body kinematics, not from seeing the ball leave the hand.
- Drift and landing displacement are in shoulder widths, because one camera cannot measure centimetres.
- Arc and automatic make detection wait for a ball and rim detector.
- One clean shot per clip.

Film in landscape at chest height, from the side or at 45°, with the full body and the hoop in frame, and do not pan.

## Stack

- Next.js 16 and React 19, exported as a static site
- `@mediapipe/tasks-vision` 1.0.1
- MediaPipe Pose Landmarker Lite float16 v1
- IndexedDB via `idb`
- Firebase Authentication, Firestore, and optional Cloud Storage
- Vitest for deterministic geometry and phase tests
- Static GitHub Pages deployment at `harsh.bet/shotlab/`

## Local development

Requirements: Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

The Firebase web config in this repository is public client configuration for the dedicated `shotlab-harsh4873` project. Access is enforced by Firebase Authentication and the checked-in security rules, not by hiding the API key.

Useful checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run build:pages
```

Pushing `main` runs the GitHub Pages workflow. The project intentionally has no `CNAME`; the `harsh.bet` apex repository supplies the shared custom domain and GitHub serves this app at `/shotlab/`.

## Firebase

The default project is declared in `.firebaserc`. Firestore and Authentication are already represented as code in `firebase.json`.

```bash
firebase deploy --only auth,firestore:rules
```

The OAuth brand's support email is deliberately not committed — it is a personal address, and this
repository is public. It is set once in the Google Cloud console under APIs & Services → OAuth
consent screen, which is the value the consent screen actually shows. `firebase deploy --only auth`
therefore leaves the existing support email in place rather than declaring it here.

Cloud Storage for Firebase requires the Blaze pay-as-you-go plan for new/default buckets. Shot summaries still sync through Firestore without raw-video storage. After enabling a bucket, deploy the owner-only video rules:

```bash
firebase deploy --only storage
```

Data layout:

```text
Firestore: users/{uid}/shots/{shotId}
Storage:   users/{uid}/videos/{shotId}/{videoId}
```

Full pose-frame sequences stay local and are excluded from Firestore writes.

## Analysis pipeline

```text
video frame
  → MediaPipe worker
  → 33 normalized + world landmarks
  → side selection and phase detection
  → geometric metrics
  → local shot record
  → optional Firestore summary sync
```

The worker tries a GPU delegate first and falls back to CPU. Analysis is serialized one frame at a time so phones do not build an inference queue.

## Roadmap

The next meaningful vision upgrade is a small basketball/rim detector and persistent tracker. That will replace the pose-only release estimate, add ball arc, and make automatic make/miss tagging possible. The shared frame types already reserve ball and rim tracking points for that phase.

Longer-term work can add multi-shot clip segmentation, calibration, multiview 3D analysis, session exports, and coaching experiments based on personal outcome correlations.

## License

MIT
