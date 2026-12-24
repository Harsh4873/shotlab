// Pose detection, off the main thread.
//
// This file is served as it is, not bundled. A bundler splits a worker into
// chunks it then loads with importScripts, which a module worker has no way to
// call, so the whole feature failed the moment someone pressed Analyze. Keeping
// the worker and the MediaPipe bundle as plain ES modules next to each other
// removes that step entirely.
import { FilesetResolver, PoseLandmarker } from './vision_bundle.mjs';

let landmarker;
let activeDelegate = 'CPU';

function send(id, payload) {
  self.postMessage({ id, ...payload });
}

async function createLandmarker(wasmBaseUrl, modelUrl, delegate) {
  const vision = await FilesetResolver.forVisionTasks(wasmBaseUrl, true);
  const options = {
    baseOptions: { modelAssetPath: modelUrl, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    outputSegmentationMasks: false,
  };
  if (delegate === 'GPU' && typeof OffscreenCanvas !== 'undefined') options.canvas = new OffscreenCanvas(1, 1);
  return PoseLandmarker.createFromOptions(vision, options);
}

async function initialize(message) {
  landmarker?.close();
  landmarker = undefined;
  try {
    landmarker = await createLandmarker(message.wasmBaseUrl, message.modelUrl, 'GPU');
    activeDelegate = 'GPU';
  } catch {
    // No GPU here, or the browser refuses one to a worker. The CPU build is slower but gives the same numbers.
    landmarker = await createLandmarker(message.wasmBaseUrl, message.modelUrl, 'CPU');
    activeDelegate = 'CPU';
  }
  send(message.id, { type: 'ready', delegate: activeDelegate });
}

function point(landmark, index) {
  return { index, x: landmark.x, y: landmark.y, z: landmark.z, visibility: landmark.visibility };
}

function analyze(message) {
  if (!landmarker) throw new Error('Pose engine is not ready.');
  try {
    const result = landmarker.detectForVideo(message.bitmap, message.timestampMs);
    const landmarks = (result.landmarks[0] ?? []).map(point);
    const worldLandmarks = (result.worldLandmarks[0] ?? []).map(point);
    const confidence = landmarks.length
      ? landmarks.reduce((sum, landmark) => sum + (landmark.visibility ?? 0), 0) / landmarks.length
      : 0;
    send(message.id, {
      type: 'result',
      frame: {
        frameIndex: message.frameIndex,
        timestampMs: message.timestampMs,
        landmarks,
        worldLandmarks,
        poseConfidence: confidence,
      },
    });
  } finally {
    message.bitmap.close();
  }
}

self.onmessage = async (event) => {
  const message = event.data;
  try {
    if (message.type === 'init') {
      await initialize(message);
      return;
    }
    if (message.type === 'analyze') {
      analyze(message);
      return;
    }
    landmarker?.close();
    landmarker = undefined;
    send(message.id, { type: 'closed' });
  } catch (error) {
    if (message.type === 'analyze') message.bitmap.close();
    send(message.id, { type: 'error', error: error instanceof Error ? error.message : 'Pose analysis failed.' });
  }
};
