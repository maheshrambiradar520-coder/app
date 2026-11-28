export interface PoseLandmark {
  x: number; // Normalized 0..1 left-to-right
  y: number; // Normalized 0..1 top-to-bottom
  z?: number;
  visibility?: number;
}

export interface GarmentCanvasBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotationDeg: number;
  anchorZone: string;
}

export interface BodyProportionEstimate {
  estimatedShoulderCm: number;
  estimatedChestCm: number;
  estimatedWaistCm: number;
  estimatedHipCm: number;
  estimatedArmCm: number;
  estimatedInseamCm: number;
  shoulderToHipRatio: number;
  silhouetteType: 'Inverted Triangle' | 'Balanced Athletic' | 'Pear / A-Line' | 'Rectangle';
  confidence: 'MediaPipe Pose Landmarks' | 'Default Calibration Fallback';
  disclaimer: string;
}

export interface PoseDetectionResult {
  landmarks: PoseLandmark[];
  source: 'mediapipe' | 'fallback';
  message: string;
}

// Key MediaPipe PoseLandmarker indices
export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const POSE_SKELETON_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

/**
 * Generates realistic normalized human pose landmarks for an upright portrait
 * so 2D Virtual Try-On and calibration remain fully functional even offline or
 * when browser WASM/CDN access is restricted.
 */
export function getDefaultTorsoLandmarks(): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.9,
  }));
  pts[POSE_IDX.NOSE] = { x: 0.5, y: 0.14, visibility: 0.95 };
  pts[POSE_IDX.LEFT_SHOULDER] = { x: 0.63, y: 0.27, visibility: 0.96 };
  pts[POSE_IDX.RIGHT_SHOULDER] = { x: 0.37, y: 0.27, visibility: 0.96 };
  pts[POSE_IDX.LEFT_ELBOW] = { x: 0.68, y: 0.43, visibility: 0.92 };
  pts[POSE_IDX.RIGHT_ELBOW] = { x: 0.32, y: 0.43, visibility: 0.92 };
  pts[POSE_IDX.LEFT_WRIST] = { x: 0.69, y: 0.56, visibility: 0.9 };
  pts[POSE_IDX.RIGHT_WRIST] = { x: 0.31, y: 0.56, visibility: 0.9 };
  pts[POSE_IDX.LEFT_HIP] = { x: 0.59, y: 0.54, visibility: 0.95 };
  pts[POSE_IDX.RIGHT_HIP] = { x: 0.41, y: 0.54, visibility: 0.95 };
  pts[POSE_IDX.LEFT_KNEE] = { x: 0.58, y: 0.74, visibility: 0.9 };
  pts[POSE_IDX.RIGHT_KNEE] = { x: 0.42, y: 0.74, visibility: 0.9 };
  pts[POSE_IDX.LEFT_ANKLE] = { x: 0.57, y: 0.92, visibility: 0.88 };
  pts[POSE_IDX.RIGHT_ANKLE] = { x: 0.43, y: 0.92, visibility: 0.88 };
  return pts;
}

function dist2D(a: PoseLandmark, b: PoseLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Pure deterministic geometry helper: maps detected shoulders, hips, and ankles
 * onto an HTML Canvas placement box for tops, outerwear, dresses, or bottoms.
 */
export function computeGarmentBoxFromLandmarks(
  landmarks: PoseLandmark[],
  category: string,
  canvasWidth: number,
  canvasHeight: number,
): GarmentCanvasBox {
  const safePts = landmarks.length >= 29 ? landmarks : getDefaultTorsoLandmarks();
  const lShoulder = safePts[POSE_IDX.LEFT_SHOULDER];
  const rShoulder = safePts[POSE_IDX.RIGHT_SHOULDER];
  const lHip = safePts[POSE_IDX.LEFT_HIP];
  const rHip = safePts[POSE_IDX.RIGHT_HIP];
  const lAnkle = safePts[POSE_IDX.LEFT_ANKLE];
  const rAnkle = safePts[POSE_IDX.RIGHT_ANKLE];

  const shoulderMidX = ((lShoulder.x + rShoulder.x) / 2) * canvasWidth;
  const shoulderMidY = ((lShoulder.y + rShoulder.y) / 2) * canvasHeight;
  const hipMidX = ((lHip.x + rHip.x) / 2) * canvasWidth;
  const hipMidY = ((lHip.y + rHip.y) / 2) * canvasHeight;
  const ankleMidY = ((lAnkle.y + rAnkle.y) / 2) * canvasHeight;

  const shoulderSpanPx = Math.max(
    canvasWidth * 0.18,
    Math.hypot((lShoulder.x - rShoulder.x) * canvasWidth, (lShoulder.y - rShoulder.y) * canvasHeight),
  );
  const hipSpanPx = Math.max(
    canvasWidth * 0.16,
    Math.hypot((lHip.x - rHip.x) * canvasWidth, (lHip.y - rHip.y) * canvasHeight),
  );
  const torsoHeightPx = Math.max(canvasHeight * 0.18, Math.abs(hipMidY - shoulderMidY));

  // Shoulder tilt angle (clamped cleanly to avoid extreme flips on side-angled photos)
  const rawAngleRad = Math.atan2(
    (lShoulder.y - rShoulder.y) * canvasHeight,
    (lShoulder.x - rShoulder.x) * canvasWidth,
  );
  let rotationDeg = (rawAngleRad * 180) / Math.PI;
  if (rotationDeg > 90) rotationDeg -= 180;
  if (rotationDeg < -90) rotationDeg += 180;
  rotationDeg = Math.max(-18, Math.min(18, Math.round(rotationDeg * 10) / 10));

  const cat = category.toLowerCase();

  if (cat.includes('trouser') || cat.includes('jean') || cat.includes('pant') || cat.includes('bottom') || cat.includes('chino')) {
    const legHeight = Math.max(torsoHeightPx * 1.35, Math.abs(ankleMidY - hipMidY) * 1.05);
    const width = Math.min(canvasWidth * 0.72, hipSpanPx * 1.95);
    const height = Math.min(canvasHeight * 0.56, legHeight);
    return {
      x: Math.round(hipMidX - width / 2),
      y: Math.round(hipMidY - torsoHeightPx * 0.16),
      width: Math.round(width),
      height: Math.round(height),
      rotationDeg: Math.round(rotationDeg * 0.4 * 10) / 10,
      anchorZone: 'Waist & hips to ankles',
    };
  }

  if (cat.includes('dress') || cat.includes('ethnic') || cat.includes('sherwani') || cat.includes('lehenga') || cat.includes('kurta')) {
    const width = Math.min(canvasWidth * 0.78, shoulderSpanPx * 1.72);
    const height = Math.min(canvasHeight * 0.68, torsoHeightPx * 2.05);
    return {
      x: Math.round(shoulderMidX - width / 2),
      y: Math.round(shoulderMidY - torsoHeightPx * 0.15),
      width: Math.round(width),
      height: Math.round(height),
      rotationDeg,
      anchorZone: 'Shoulders through full silhouette',
    };
  }

  // Tops, Shirts, T-shirts, Blazers, Jackets
  const isOuterwear = cat.includes('blazer') || cat.includes('jacket') || cat.includes('coat');
  const widthMultiplier = isOuterwear ? 1.75 : 1.58;
  const heightMultiplier = isOuterwear ? 1.48 : 1.36;
  const width = Math.min(canvasWidth * 0.76, shoulderSpanPx * widthMultiplier);
  const height = Math.min(canvasHeight * 0.52, torsoHeightPx * heightMultiplier);

  return {
    x: Math.round(shoulderMidX - width / 2),
    y: Math.round(shoulderMidY - torsoHeightPx * 0.18),
    width: Math.round(width),
    height: Math.round(height),
    rotationDeg,
    anchorZone: isOuterwear ? 'Shoulders, lapels & upper torso' : 'Shoulders to waist',
  };
}

/**
 * Estimates approximate body proportions in centimetres from detected pose landmarks
 * calibrated against the user's manually entered Height (cm).
 * Explicitly returns an uncertainty disclaimer requiring manual measurement confirmation.
 */
export function estimateBodyProportionsFromLandmarks(
  landmarks: PoseLandmark[],
  heightCm: number,
  source: 'mediapipe' | 'fallback',
): BodyProportionEstimate {
  const safePts = landmarks.length >= 29 ? landmarks : getDefaultTorsoLandmarks();
  const safeHeight = Math.max(135, Math.min(215, Number(heightCm) || 175));

  const nose = safePts[POSE_IDX.NOSE];
  const lShoulder = safePts[POSE_IDX.LEFT_SHOULDER];
  const rShoulder = safePts[POSE_IDX.RIGHT_SHOULDER];
  const lElbow = safePts[POSE_IDX.LEFT_ELBOW];
  const lWrist = safePts[POSE_IDX.LEFT_WRIST];
  const lHip = safePts[POSE_IDX.LEFT_HIP];
  const rHip = safePts[POSE_IDX.RIGHT_HIP];
  const lKnee = safePts[POSE_IDX.LEFT_KNEE];
  const lAnkle = safePts[POSE_IDX.LEFT_ANKLE];

  const shoulderNorm = Math.max(0.12, dist2D(lShoulder, rShoulder));
  const hipNorm = Math.max(0.1, dist2D(lHip, rHip));
  const armNorm = dist2D(lShoulder, lElbow) + dist2D(lElbow, lWrist);
  const legNorm = dist2D(lHip, lKnee) + dist2D(lKnee, lAnkle);
  const visibleHeightNorm = Math.max(0.45, Math.abs(lAnkle.y - nose.y) * 1.12);

  const cmPerNorm = safeHeight / visibleHeightNorm;

  // Clamp to realistic anthropometric bounds so camera perspective skew never outputs absurd values
  const clamp = (val: number, min: number, max: number) =>
    Math.round(Math.max(min, Math.min(max, val)) * 10) / 10;

  const estimatedShoulderCm = clamp(shoulderNorm * cmPerNorm * 0.92, 34, 58);
  const shoulderToHipRatio = Math.round((shoulderNorm / hipNorm) * 100) / 100;
  const estimatedChestCm = clamp(estimatedShoulderCm * 2.16, 76, 132);
  const estimatedHipCm = clamp(hipNorm * cmPerNorm * 2.65, 80, 136);
  const estimatedWaistCm = clamp(estimatedHipCm * (shoulderToHipRatio > 1.25 ? 0.82 : 0.85), 60, 122);
  const estimatedArmCm = clamp(armNorm * cmPerNorm * 0.96, 52, 74);
  const estimatedInseamCm = clamp(legNorm * cmPerNorm * 0.84, 65, 94);

  let silhouetteType: BodyProportionEstimate['silhouetteType'] = 'Balanced Athletic';
  if (shoulderToHipRatio >= 1.32) silhouetteType = 'Inverted Triangle';
  else if (shoulderToHipRatio <= 1.04) silhouetteType = 'Pear / A-Line';
  else if (shoulderToHipRatio < 1.18) silhouetteType = 'Rectangle';

  return {
    estimatedShoulderCm,
    estimatedChestCm,
    estimatedWaistCm,
    estimatedHipCm,
    estimatedArmCm,
    estimatedInseamCm,
    shoulderToHipRatio,
    silhouetteType,
    confidence:
      source === 'mediapipe' ? 'MediaPipe Pose Landmarks' : 'Default Calibration Fallback',
    disclaimer:
      'Approximate visual proportion estimate scaled from your entered height. Camera lens angle and posture affect 2D estimates — confirm or adjust manual tape measurements for accurate sizing.',
  };
}

const BENIGN_MEDIAPIPE_STDERR_PATTERNS = [
  /^\s*INFO:\s*Created TensorFlow Lite/i,
  /^\s*INFO:\s*.*XNNPACK/i,
  /^\s*I\d{4}\s+.*(tflite|xnnpack|mediapipe|vision)/i,
  /^\s*W\d{4}\s+.*gl_context/i,
];

/**
 * MediaPipe's Emscripten WASM runtime writes benign TensorFlow Lite startup
 * messages (e.g. "INFO: Created TensorFlow Lite XNNPACK delegate for CPU.")
 * to C++ stderr, which Emscripten forwards to console.error.
 */
export function isBenignMediaPipeLog(args: unknown[]): boolean {
  if (!args.length) return false;
  const text = args
    .map((arg) => (typeof arg === 'string' ? arg : arg instanceof Error ? arg.message : ''))
    .join(' ')
    .trim();
  if (!text) return false;
  return BENIGN_MEDIAPIPE_STDERR_PATTERNS.some((pattern) => pattern.test(text));
}

let mediaPipeConsolePatched = false;

function ensureMediaPipeConsoleFilter(): void {
  if (mediaPipeConsolePatched || typeof console === 'undefined' || typeof console.error !== 'function') {
    return;
  }
  mediaPipeConsolePatched = true;
  const originalConsoleError = console.error.bind(console);
  const originalConsoleInfo =
    typeof console.info === 'function' ? console.info.bind(console) : console.log.bind(console);

  console.error = (...args: unknown[]) => {
    if (isBenignMediaPipeLog(args)) {
      originalConsoleInfo(...args);
      return;
    }
    originalConsoleError(...args);
  };
}

let cachedLandmarkerPromise: Promise<unknown> | null = null;

async function getPoseLandmarker() {
  ensureMediaPipeConsoleFilter();
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const cdnModuleUrl =
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/+esm';
      const vision = (await import(/* @vite-ignore */ cdnModuleUrl)) as {
        FilesetResolver: {
          forVisionTasks: (wasmRoot: string) => Promise<unknown>;
        };
        PoseLandmarker: {
          createFromOptions: (fileset: unknown, options: Record<string, unknown>) => Promise<unknown>;
        };
      };
      const wasmFileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
      );
      return await vision.PoseLandmarker.createFromOptions(wasmFileset, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        numPoses: 1,
      });
    })();
  }
  return cachedLandmarkerPromise;
}

/**
 * Runs MediaPipe Pose Landmarker in the browser on an uploaded or webcam-captured image.
 * Gracefully falls back to calibrated default torso landmarks if offline or if no body pose is detected.
 */
export async function detectPoseLandmarksFromImage(
  imageEl: HTMLImageElement | HTMLCanvasElement,
): Promise<PoseDetectionResult> {
  ensureMediaPipeConsoleFilter();
  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('MediaPipe model load timed out')), 9000),
    );
    const landmarker = (await Promise.race([getPoseLandmarker(), timeoutPromise])) as {
      detect: (el: HTMLImageElement | HTMLCanvasElement) => {
        landmarks?: Array<Array<PoseLandmark>>;
      };
    };

    const result = landmarker.detect(imageEl);
    const firstPose = result?.landmarks?.[0];
    if (firstPose && firstPose.length >= 29) {
      return {
        landmarks: firstPose,
        source: 'mediapipe',
        message: 'MediaPipe Pose Landmarker detected shoulders, waist, hips, and limbs.',
      };
    }
    return {
      landmarks: getDefaultTorsoLandmarks(),
      source: 'fallback',
      message: 'Full body pose was not clearly visible — applied centered proportion guides (use sliders to fine-tune).',
    };
  } catch {
    cachedLandmarkerPromise = null;
    return {
      landmarks: getDefaultTorsoLandmarks(),
      source: 'fallback',
      message: 'Using local proportion alignment fallback — use manual adjustment controls for exact placement.',
    };
  }
}
