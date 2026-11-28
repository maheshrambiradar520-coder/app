import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Columns2,
  Download,
  Eye,
  EyeOff,
  Info,
  Loader2,
  RefreshCw,
  Ruler,
  Scan,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { ASSETS } from '../data/assets';
import {
  calculateRegionalSizes,
  cmToInches,
  compareGarmentToFitProfile,
  FitPreferenceType,
  inchesToCm,
  MeasurementUnit,
  PreferredClothingSize,
} from '../services/fitEngine';
import { GARMENT_SIZE_CHART, recommendSizeFromChart } from '../services/localAiEngine';
import {
  BodyProportionEstimate,
  computeGarmentBoxFromLandmarks,
  detectPoseLandmarksFromImage,
  estimateBodyProportionsFromLandmarks,
  getDefaultTorsoLandmarks,
  POSE_IDX,
  POSE_SKELETON_CONNECTIONS,
  PoseLandmark,
} from '../services/poseEngine';
import { FashionImage } from './BrandLogo';

const UNDERTONE_PALETTES = {
  Warm: {
    description:
      'Golden, amber, or olive undertones shine in warm ivory, camel, forest olive, terracotta, and brushed gold accents.',
    best: ['Ivory', 'Camel', 'Forest', 'Olive', 'Cognac', 'Gold', 'Burgundy'],
    avoid: ['Stark Icy Neon', 'Ashy Lilac'],
  },
  Cool: {
    description:
      'Rosy or crisp neutral-cool undertones pair effortlessly with optic white, midnight navy, obsidian, charcoal, and silver.',
    best: ['White', 'Navy', 'Black', 'Emerald', 'Charcoal', 'Slate', 'Indigo'],
    avoid: ['Muddy Mustard', 'Rust Orange'],
  },
  Neutral: {
    description:
      'Balanced undertones harmonize cleanly across oatmeal cream, deep emerald, midnight navy, taupe, and brushed silver or gold.',
    best: ['Cream', 'Emerald', 'Navy', 'Black', 'Sand', 'Burgundy', 'Ivory'],
    avoid: ['Overly Saturated Fluorescent Tones'],
  },
};

const FIT_PREFERENCES: FitPreferenceType[] = ['Slim', 'Regular', 'Relaxed', 'Oversized'];
const PREFERRED_SIZES: PreferredClothingSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

interface SavedPreview {
  id: string;
  garmentName: string;
  dataUrl: string;
  createdAt: string;
}

interface StyleDNAAndTryOnViewProps {
  initialTab?: 'dna' | 'try-on';
}

export const StyleDNAAndTryOnView: React.FC<StyleDNAAndTryOnViewProps> = ({
  initialTab = 'dna',
}) => {
  const {
    profile,
    updateProfile,
    fitProfile,
    updateFitProfile,
    wardrobe,
    thriftProducts,
    tryOnOutfit,
    savedOutfits,
    notify,
  } = useReWear();

  const [tab, setTab] = useState<'dna' | 'try-on'>(initialTab);
  const [unit, setUnit] = useState<MeasurementUnit>(fitProfile.unit);
  const [savedNotice, setSavedNotice] = useState(false);

  // Garment flat-measurement comparison inputs
  const [garmentChest, setGarmentChest] = useState('106');
  const [garmentWaist, setGarmentWaist] = useState('84');
  const [garmentShoulder, setGarmentShoulder] = useState('46');

  // MediaPipe Proportion Calibration state (Body Measurements tab)
  const [proportionPhotoUrl, setProportionPhotoUrl] = useState<string | null>(null);
  const [detectingProportions, setDetectingProportions] = useState(false);
  const [proportionEstimate, setProportionEstimate] = useState<BodyProportionEstimate | null>(null);
  const proportionInputRef = useRef<HTMLInputElement>(null);

  // Virtual Try-On (MediaPipe Pose Landmarker + HTML5 Canvas)
  const activeOutfit = tryOnOutfit || savedOutfits[0];
  const [userPhotoSrc, setUserPhotoSrc] = useState<string>(ASSETS.heroEditorial);
  const [customGarmentSrc, setCustomGarmentSrc] = useState<string | null>(null);
  const [customGarmentName, setCustomGarmentName] = useState<string>('Custom Uploaded Garment');
  const [garmentSourceTab, setGarmentSourceTab] = useState<'wardrobe' | 'marketplace' | 'upload'>('wardrobe');

  const defaultGarmentId =
    activeOutfit?.outerwear?.id ||
    activeOutfit?.top?.id ||
    activeOutfit?.fullBody?.id ||
    wardrobe[0]?.id ||
    '';
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(defaultGarmentId);

  const [landmarks, setLandmarks] = useState<PoseLandmark[]>(() => getDefaultTorsoLandmarks());
  const [poseSource, setPoseSource] = useState<'mediapipe' | 'fallback'>('fallback');
  const [poseStatusMessage, setPoseStatusMessage] = useState<string>(
    'Ready — upload your photo or capture with your camera to run MediaPipe Pose Landmarker.',
  );
  const [detectingPose, setDetectingPose] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [sideBySide, setSideBySide] = useState(false);

  // Manual 2D Canvas adjustment controls
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [scalePct, setScalePct] = useState(100);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [opacityPct, setOpacityPct] = useState(88);

  // Live Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Canvas & file refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoUploadRef = useRef<HTMLInputElement | null>(null);
  const garmentUploadRef = useRef<HTMLInputElement | null>(null);
  const [savedPreviews, setSavedPreviews] = useState<SavedPreview[]>([]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Cleanup webcam stream cleanly on unmount or tab change
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera access is unavailable in this browser context. Upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraError('Camera permission was denied or no webcam was detected. You can upload any portrait photo below.');
    }
  };

  const captureFromCamera = (target: 'try-on' | 'proportions') => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = video.videoWidth;
    snapCanvas.height = video.videoHeight;
    const ctx = snapCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);
    const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    if (target === 'try-on') {
      setUserPhotoSrc(dataUrl);
      void runPoseDetectionOnSrc(dataUrl);
    } else {
      setProportionPhotoUrl(dataUrl);
      void runProportionEstimationOnSrc(dataUrl);
    }
    notify('Camera Snapshot Captured', 'Running MediaPipe Pose Landmarker locally in your browser.', 'success');
  };

  const selectedGarment = useMemo(() => {
    if (garmentSourceTab === 'upload' && customGarmentSrc) {
      return {
        id: 'custom-upload',
        name: customGarmentName,
        category: 'Shirts',
        image: customGarmentSrc,
        color: 'Custom',
      };
    }
    if (garmentSourceTab === 'marketplace') {
      const found = thriftProducts.find((t) => t.id === selectedGarmentId) || thriftProducts[0];
      return found
        ? { id: found.id, name: found.name, category: found.category, image: found.image, color: found.color }
        : null;
    }
    const found = wardrobe.find((w) => w.id === selectedGarmentId) || wardrobe[0];
    return found
      ? { id: found.id, name: found.name, category: found.category, image: found.image, color: found.color }
      : null;
  }, [garmentSourceTab, customGarmentSrc, customGarmentName, thriftProducts, wardrobe, selectedGarmentId]);

  const loadImageElement = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = src;
    });

  const runPoseDetectionOnSrc = useCallback(async (src: string) => {
    setDetectingPose(true);
    setPoseStatusMessage('Running MediaPipe Pose Landmarker to locate shoulders, waist, and hips...');
    try {
      const img = await loadImageElement(src);
      const result = await detectPoseLandmarksFromImage(img);
      setLandmarks(result.landmarks);
      setPoseSource(result.source);
      setPoseStatusMessage(result.message);
      setOffsetX(0);
      setOffsetY(0);
      setScalePct(100);
      setRotationOffset(0);
    } catch {
      setLandmarks(getDefaultTorsoLandmarks());
      setPoseSource('fallback');
      setPoseStatusMessage('Applied centered proportion guides — use manual controls to fine-tune.');
    } finally {
      setDetectingPose(false);
    }
  }, []);

  const runProportionEstimationOnSrc = useCallback(
    async (src: string) => {
      setDetectingProportions(true);
      try {
        const img = await loadImageElement(src);
        const result = await detectPoseLandmarksFromImage(img);
        const estimate = estimateBodyProportionsFromLandmarks(
          result.landmarks,
          fitProfile.heightCm,
          result.source,
        );
        setProportionEstimate(estimate);
        notify(
          'Approximate Proportions Detected',
          'Review and confirm with manual tape measurements for accurate sizing.',
          'success',
        );
      } catch {
        const fallback = estimateBodyProportionsFromLandmarks(
          getDefaultTorsoLandmarks(),
          fitProfile.heightCm,
          'fallback',
        );
        setProportionEstimate(fallback);
      } finally {
        setDetectingProportions(false);
      }
    },
    [fitProfile.heightCm, notify],
  );

  // Render the 2D Virtual Clothing Preview on HTML5 <canvas>
  useEffect(() => {
    if (tab !== 'try-on') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const W = canvas.width;
    const H = canvas.height;

    const drawScene = async () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#EFECE4';
      ctx.fillRect(0, 0, W, H);

      try {
        const bgImg = await loadImageElement(userPhotoSrc);
        if (cancelled) return;
        // Cover-fit portrait onto canvas
        const scale = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
        const drawW = bgImg.naturalWidth * scale;
        const drawH = bgImg.naturalHeight * scale;
        const dx = (W - drawW) / 2;
        const dy = (H - drawH) / 2;
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
      } catch {
        ctx.fillStyle = '#222222';
        ctx.fillRect(0, 0, W, H);
      }

      // Compute MediaPipe-anchored garment bounding box
      const box = computeGarmentBoxFromLandmarks(
        landmarks,
        selectedGarment?.category || 'Shirts',
        W,
        H,
      );

      if (selectedGarment?.image) {
        try {
          const gImg = await loadImageElement(selectedGarment.image);
          if (cancelled) return;

          const scaledW = (box.width * scalePct) / 100;
          const scaledH = (box.height * scalePct) / 100;
          const centerX = box.x + box.width / 2 + offsetX;
          const centerY = box.y + box.height / 2 + offsetY;
          const totalRad = ((box.rotationDeg + rotationOffset) * Math.PI) / 180;

          ctx.save();
          ctx.translate(centerX, centerY);
          ctx.rotate(totalRad);
          ctx.globalAlpha = opacityPct / 100;

          // Soft rounded mask clip for clean 2D clothing drape preview
          const radius = 22;
          const rx = -scaledW / 2;
          const ry = -scaledH / 2;
          ctx.beginPath();
          ctx.moveTo(rx + radius, ry);
          ctx.lineTo(rx + scaledW - radius, ry);
          ctx.quadraticCurveTo(rx + scaledW, ry, rx + scaledW, ry + radius);
          ctx.lineTo(rx + scaledW, ry + scaledH - radius);
          ctx.quadraticCurveTo(rx + scaledW, ry + scaledH, rx + scaledW - radius, ry + scaledH);
          ctx.lineTo(rx + radius, ry + scaledH);
          ctx.quadraticCurveTo(rx, ry + scaledH, rx, ry + scaledH - radius);
          ctx.lineTo(rx, ry + radius);
          ctx.quadraticCurveTo(rx, ry, rx + radius, ry);
          ctx.closePath();
          ctx.shadowColor = 'rgba(0,0,0,0.28)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 8;
          ctx.clip();

          ctx.drawImage(gImg, rx, ry, scaledW, scaledH);
          ctx.restore();
        } catch {
          // ignore broken garment image
        }
      }

      // Optional MediaPipe Pose Landmarks skeleton overlay
      if (showSkeleton && landmarks.length >= 29) {
        ctx.save();
        ctx.strokeStyle = 'rgba(197, 164, 109, 0.9)';
        ctx.lineWidth = 2.5;
        POSE_SKELETON_CONNECTIONS.forEach(([aIdx, bIdx]) => {
          const a = landmarks[aIdx];
          const b = landmarks[bIdx];
          if (!a || !b) return;
          ctx.beginPath();
          ctx.moveTo(a.x * W, a.y * H);
          ctx.lineTo(b.x * W, b.y * H);
          ctx.stroke();
        });

        const keyIndices = [
          POSE_IDX.LEFT_SHOULDER,
          POSE_IDX.RIGHT_SHOULDER,
          POSE_IDX.LEFT_HIP,
          POSE_IDX.RIGHT_HIP,
          POSE_IDX.LEFT_ELBOW,
          POSE_IDX.RIGHT_ELBOW,
        ];
        keyIndices.forEach((idx) => {
          const pt = landmarks[idx];
          if (!pt) return;
          ctx.beginPath();
          ctx.arc(pt.x * W, pt.y * H, 6, 0, Math.PI * 2);
          ctx.fillStyle = idx === 11 || idx === 12 ? '#176B4D' : '#C5A46D';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        });
        ctx.restore();
      }

      // Explicit bottom-left canvas watermark identifying 2D Virtual Clothing Preview
      ctx.save();
      ctx.fillStyle = 'rgba(17, 17, 17, 0.76)';
      ctx.fillRect(14, H - 44, 326, 30);
      ctx.fillStyle = '#F8F7F4';
      ctx.font = '600 12px Manrope, sans-serif';
      ctx.fillText('2D Virtual Clothing Preview · MediaPipe + Canvas', 24, H - 25);
      ctx.restore();
    };

    void drawScene();
    return () => {
      cancelled = true;
    };
  }, [
    tab,
    userPhotoSrc,
    selectedGarment,
    landmarks,
    offsetX,
    offsetY,
    scalePct,
    rotationOffset,
    opacityPct,
    showSkeleton,
  ]);

  const handleSaveCanvasPreview = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const next: SavedPreview = {
        id: `prev-${Date.now()}`,
        garmentName: selectedGarment?.name || '2D Look',
        dataUrl,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setSavedPreviews((prev) => [next, ...prev].slice(0, 6));

      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `ReWear-2D-Preview-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify('2D Preview Saved', 'Downloaded PNG preview and added to your session gallery.', 'success');
    } catch {
      notify('Unable to export PNG', 'Try uploading a local photo if cross-origin image restrictions apply.', 'warning');
    }
  };

  // Measurement helpers
  const displayVal = (cm: number) => (unit === 'in' ? cmToInches(cm) : cm);
  const handleNumericChange = (
    field:
      | 'heightCm'
      | 'weightKg'
      | 'chestCm'
      | 'waistCm'
      | 'hipCm'
      | 'shoulderCm'
      | 'sleeveCm'
      | 'inseamCm'
      | 'neckCm'
      | 'footLengthCm',
    raw: string,
    isLength = true,
  ) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const nextCm = isLength && unit === 'in' ? inchesToCm(parsed) : parsed;
    updateFitProfile({ [field]: nextCm, unit });
  };

  const regionalSizes = useMemo(() => calculateRegionalSizes(fitProfile), [fitProfile]);
  const topSizeChartRec = useMemo(() => recommendSizeFromChart(fitProfile, 'Shirts'), [fitProfile]);
  const bottomSizeChartRec = useMemo(() => recommendSizeFromChart(fitProfile, 'Trousers'), [fitProfile]);
  const garmentComparison = useMemo(
    () =>
      compareGarmentToFitProfile(fitProfile, {
        garmentChestCm: Number(garmentChest) || undefined,
        garmentWaistCm: Number(garmentWaist) || undefined,
        garmentShoulderCm: Number(garmentShoulder) || undefined,
      }),
    [fitProfile, garmentChest, garmentWaist, garmentShoulder],
  );

  const palette = UNDERTONE_PALETTES[profile.undertone];

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              MediaPipe Pose Landmarker · HTML5 Canvas · Garment Size Charts
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              {tab === 'dna' ? 'Smart Body Measurements & Fit' : '2D Virtual Try-On Studio'}
            </h1>
            <p className="text-sm sm:text-base text-[#5F5F5F] dark:text-[#A3A3A3] mt-1">
              {tab === 'dna'
                ? 'Save your exact manual measurements, calibrate proportions with MediaPipe, and match real garment size charts.'
                : 'Upload your photo or use your live camera to detect body landmarks and preview clothing on an interactive 2D canvas.'}
            </p>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-[#EFECE4] dark:bg-[#1A1A1A] shrink-0">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setTab('dna');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'dna' ? 'bg-[#176B4D] text-white' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
              }`}
            >
              Body Measurements &amp; Fit
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setTab('try-on');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'try-on' ? 'bg-[#176B4D] text-white' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
              }`}
            >
              2D Virtual Try-On
            </button>
          </div>
        </div>

        {tab === 'dna' ? (
          <div className="space-y-8">
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 cols: Smart Body Measurements Form (All 9 Requested Fields) */}
              <section className="lg:col-span-7 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
                    <h2 className="font-editorial text-2xl font-medium">
                      Smart Body Measurements
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8F7F4] dark:bg-[#121212] text-xs">
                    {(['cm', 'in'] as MeasurementUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          setUnit(u);
                          updateFitProfile({ unit: u });
                        }}
                        className={`px-3 py-1 rounded-md font-mono font-semibold ${
                          unit === u ? 'bg-[#176B4D] text-white' : 'opacity-65'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary 8 Numeric Measurements */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {[
                    { key: 'heightCm' as const, label: `Height (${unit})`, val: displayVal(fitProfile.heightCm), isLen: true },
                    { key: 'weightKg' as const, label: 'Weight (kg)', val: fitProfile.weightKg, isLen: false },
                    { key: 'chestCm' as const, label: `Chest (${unit})`, val: displayVal(fitProfile.chestCm), isLen: true },
                    { key: 'shoulderCm' as const, label: `Shoulder Width (${unit})`, val: displayVal(fitProfile.shoulderCm), isLen: true },
                    { key: 'waistCm' as const, label: `Waist (${unit})`, val: displayVal(fitProfile.waistCm), isLen: true },
                    { key: 'hipCm' as const, label: `Hip (${unit})`, val: displayVal(fitProfile.hipCm), isLen: true },
                    { key: 'sleeveCm' as const, label: `Arm Length (${unit})`, val: displayVal(fitProfile.sleeveCm), isLen: true },
                    { key: 'inseamCm' as const, label: `Inseam (${unit})`, val: displayVal(fitProfile.inseamCm), isLen: true },
                  ].map((field) => (
                    <div key={field.key}>
                      <label htmlFor={`fit-${field.key}`} className="block text-[11px] font-semibold opacity-75 mb-1">
                        {field.label}
                      </label>
                      <input
                        id={`fit-${field.key}`}
                        type="number"
                        step="0.5"
                        value={field.val}
                        onChange={(e) => handleNumericChange(field.key, e.target.value, field.isLen)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] font-mono tabular-nums"
                      />
                    </div>
                  ))}
                </div>

                {/* Preferred Clothing Size + Fit Preference */}
                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold">Preferred Clothing Size</span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {PREFERRED_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateFitProfile({ preferredSize: sz })}
                          className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                            fitProfile.preferredSize === sz
                              ? 'bg-[#176B4D] text-white border-[#176B4D]'
                              : 'bg-[#F8F7F4] dark:bg-[#121212] border-[#111111]/12 dark:border-[#2E2E2E]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold">Preferred Garment Drape</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {FIT_PREFERENCES.map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => updateFitProfile({ fitPreference: pref })}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                            fitProfile.fitPreference === pref
                              ? 'bg-[#176B4D] text-white border-[#176B4D]'
                              : 'bg-[#F8F7F4] dark:bg-[#121212] border-[#111111]/12 dark:border-[#2E2E2E]'
                          }`}
                        >
                          {pref}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* MediaPipe Approximate Proportion Detection */}
                <div className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold flex items-center gap-1.5">
                        <Scan className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
                        MediaPipe Approximate Body-Proportion Detector
                      </p>
                      <p className="text-[11px] opacity-70 mt-0.5">
                        Upload a front-facing full-body photo to estimate proportions calibrated against your {fitProfile.heightCm} cm height.
                      </p>
                    </div>
                    <input
                      ref={proportionInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const src = String(reader.result || '');
                          setProportionPhotoUrl(src);
                          void runProportionEstimationOnSrc(src);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={detectingProportions}
                      onClick={() => proportionInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      {detectingProportions ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      Estimate from Photo
                    </button>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      MediaPipe visual proportion estimates are approximate only. <strong>Always confirm or enter manual tape measurements</strong> above for accurate garment sizing.
                    </span>
                  </div>

                  {proportionEstimate && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#1A1A1A] border border-[#176B4D]/25 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#176B4D] dark:text-[#9BE3C6]">
                          {proportionEstimate.silhouetteType} · Shoulder/Hip {proportionEstimate.shoulderToHipRatio}
                        </span>
                        <span className="text-[10px] font-mono opacity-65">
                          {proportionEstimate.confidence}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                        <div>Shld: ~{proportionEstimate.estimatedShoulderCm}cm</div>
                        <div>Chest: ~{proportionEstimate.estimatedChestCm}cm</div>
                        <div>Waist: ~{proportionEstimate.estimatedWaistCm}cm</div>
                        <div>Hip: ~{proportionEstimate.estimatedHipCm}cm</div>
                        <div>Arm: ~{proportionEstimate.estimatedArmCm}cm</div>
                        <div>Inseam: ~{proportionEstimate.estimatedInseamCm}cm</div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {proportionPhotoUrl && (
                          <span className="text-[10px] opacity-60">Photo analyzed locally in browser</span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            updateFitProfile({
                              shoulderCm: proportionEstimate.estimatedShoulderCm,
                              chestCm: proportionEstimate.estimatedChestCm,
                              waistCm: proportionEstimate.estimatedWaistCm,
                              hipCm: proportionEstimate.estimatedHipCm,
                              sleeveCm: proportionEstimate.estimatedArmCm,
                              inseamCm: proportionEstimate.estimatedInseamCm,
                            });
                            notify(
                              'Approximate Estimates Applied',
                              'Please fine-tune any field with your actual tape measurement.',
                              'success',
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#176B4D] text-white text-[11px] font-semibold"
                        >
                          Apply Approximate Values (Editable)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] opacity-65">
                    Saved automatically in IndexedDB · Preferred Size: <strong>{fitProfile.preferredSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateFitProfile({ unit });
                      setSavedNotice(true);
                      notify('Body Measurements Saved', 'Persisted to IndexedDB for size chart matching.', 'success');
                      window.setTimeout(() => setSavedNotice(false), 2000);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#135A40]"
                  >
                    {savedNotice ? <Check className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    {savedNotice ? 'Saved to IndexedDB' : 'Save Fit Profile'}
                  </button>
                </div>
              </section>

              {/* Right 5 cols: Real Garment Size Chart Recommender + Flat Spec Checker */}
              <aside className="lg:col-span-5 space-y-6">
                <section className="bg-[#123C32] text-[#F8F7F4] rounded-3xl p-6 space-y-4 border border-[#C5A46D]/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                        Actual Garment Size Chart Match
                      </p>
                      <h2 className="font-editorial text-2xl mt-0.5">Recommended Sizes</h2>
                    </div>
                    <span className="font-mono text-xs text-[#C5A46D] tabular-nums">
                      {topSizeChartRec.confidencePct}% Match
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-white/10 space-y-1">
                      <span className="text-white/65">Tops, Shirts &amp; Blazers</span>
                      <div className="text-lg font-mono font-bold text-[#C5A46D]">
                        {topSizeChartRec.recommendedSize} · IN {topSizeChartRec.chartRow.inLabel}
                      </div>
                      <div className="text-[11px] text-white/75">
                        UK {topSizeChartRec.chartRow.ukLabel} · EU {topSizeChartRec.chartRow.euLabel}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-white/10 space-y-1">
                      <span className="text-white/65">Trousers &amp; Denim</span>
                      <div className="text-lg font-mono font-bold text-[#C5A46D]">
                        {bottomSizeChartRec.recommendedSize} · {regionalSizes.bottomWaistIn}
                      </div>
                      <div className="text-[11px] text-white/75">
                        Inseam {fitProfile.inseamCm} cm · Shoe {regionalSizes.shoeUK}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-white/80 leading-relaxed">{topSizeChartRec.explanation}</p>

                  {/* Compact Actual Garment Size Chart Table */}
                  <div className="overflow-x-auto pt-2 border-t border-white/15">
                    <table className="w-full text-[11px] font-mono tabular-nums text-left">
                      <thead className="text-white/60">
                        <tr>
                          <th className="py-1 pr-2">Size</th>
                          <th className="py-1 pr-2">IN/EU</th>
                          <th className="py-1 pr-2">Chest (cm)</th>
                          <th className="py-1">Waist (cm)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {GARMENT_SIZE_CHART.map((row) => {
                          const isRec = row.size === topSizeChartRec.recommendedSize;
                          return (
                            <tr
                              key={row.size}
                              className={isRec ? 'text-[#C5A46D] font-bold bg-white/10' : 'text-white/75'}
                            >
                              <td className="py-1 pr-2 pl-1">{row.size}</td>
                              <td className="py-1 pr-2">
                                {row.inLabel}/{row.euLabel}
                              </td>
                              <td className="py-1 pr-2">
                                {row.chestMinCm}-{row.chestMaxCm}
                              </td>
                              <td className="py-1">
                                {row.waistMinCm}-{row.waistMaxCm}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Garment Flat Measurement Comparison */}
                <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3 text-xs">
                  <h3 className="font-editorial text-xl font-medium">Compare Any Garment Spec</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="cmp-chest" className="block text-[10px] opacity-70 mb-1">
                        Garment Chest (cm)
                      </label>
                      <input
                        id="cmp-chest"
                        type="number"
                        value={garmentChest}
                        onChange={(e) => setGarmentChest(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="cmp-waist" className="block text-[10px] opacity-70 mb-1">
                        Garment Waist (cm)
                      </label>
                      <input
                        id="cmp-waist"
                        type="number"
                        value={garmentWaist}
                        onChange={(e) => setGarmentWaist(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="cmp-shoulder" className="block text-[10px] opacity-70 mb-1">
                        Shoulder (cm)
                      </label>
                      <input
                        id="cmp-shoulder"
                        type="number"
                        value={garmentShoulder}
                        onChange={(e) => setGarmentShoulder(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] font-mono"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] space-y-1">
                    <p className="font-bold text-[#176B4D] dark:text-[#C5A46D]">
                      Verdict: {garmentComparison.verdict}
                    </p>
                    {garmentComparison.details.map((d, idx) => (
                      <p key={idx} className="opacity-80">
                        • {d}
                      </p>
                    ))}
                  </div>
                </section>

                {/* Undertone Colour Guide */}
                <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-xl font-medium">Undertone Colour Harmony</h3>
                    <div className="flex gap-1">
                      {(['Warm', 'Cool', 'Neutral'] as const).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => updateProfile({ undertone: tone })}
                          className={`px-2.5 py-1 rounded-md font-semibold ${
                            profile.undertone === tone
                              ? 'bg-[#176B4D] text-white'
                              : 'bg-[#F8F7F4] dark:bg-[#121212] opacity-75'
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="opacity-75 leading-relaxed">{palette.description}</p>
                  <p className="text-[11px] font-semibold text-[#176B4D] dark:text-[#9BE3C6]">
                    Recommended Palette: {palette.best.join(' · ')}
                  </p>
                </section>
              </aside>
            </div>
          </div>
        ) : (
          /* TAB 2: 2D VIRTUAL TRY-ON (MEDIAPIPE POSE LANDMARKER + HTML5 CANVAS) */
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 cols: Photo/Camera Source + Garment Picker + Manual Controls */}
            <aside className="lg:col-span-5 space-y-5">
              {/* Step 1: User Photo Upload OR Live Camera */}
              <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-medium">1. Your Photo or Camera</h2>
                  <span className="text-[11px] font-mono text-[#176B4D] dark:text-[#C5A46D]">
                    {poseSource === 'mediapipe' ? 'MediaPipe Detected' : 'Proportion Guides'}
                  </span>
                </div>

                <input
                  ref={photoUploadRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const src = String(reader.result || '');
                      setUserPhotoSrc(src);
                      void runPoseDetectionOnSrc(src);
                    };
                    reader.readAsDataURL(file);
                  }}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => photoUploadRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl bg-[#176B4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#135A40]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => (cameraActive ? stopCamera() : void startCamera())}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                      cameraActive
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#F8F7F4] dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E]'
                    }`}
                  >
                    {cameraActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                    {cameraActive ? 'Stop Camera' : 'Use Camera'}
                  </button>
                </div>

                {cameraError && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 p-2.5 rounded-xl">
                    {cameraError}
                  </p>
                )}

                {cameraActive && (
                  <div className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-[3/4] max-h-64 mx-auto">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => captureFromCamera('try-on')}
                      className="w-full py-2.5 rounded-xl bg-[#C5A46D] text-[#111111] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Capture Snapshot &amp; Detect Landmarks
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={detectingPose}
                  onClick={() => void runPoseDetectionOnSrc(userPhotoSrc)}
                  className="w-full py-2.5 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  {detectingPose ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Scan className="w-3.5 h-3.5" />
                  )}
                  Run MediaPipe Pose Detection
                </button>
                <p className="text-[11px] opacity-70 leading-snug">{poseStatusMessage}</p>
              </section>

              {/* Step 2: Select or Upload Clothing Image */}
              <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-medium">2. Choose Clothing</h2>
                  <div className="flex gap-1 text-[11px]">
                    {(
                      [
                        { id: 'wardrobe', label: 'Wardrobe' },
                        { id: 'marketplace', label: 'Marketplace' },
                        { id: 'upload', label: 'Upload' },
                      ] as const
                    ).map((srcTab) => (
                      <button
                        key={srcTab.id}
                        type="button"
                        onClick={() => setGarmentSourceTab(srcTab.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold ${
                          garmentSourceTab === srcTab.id
                            ? 'bg-[#176B4D] text-white'
                            : 'bg-[#F8F7F4] dark:bg-[#121212] opacity-75'
                        }`}
                      >
                        {srcTab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {garmentSourceTab === 'upload' ? (
                  <div className="space-y-2">
                    <input
                      ref={garmentUploadRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setCustomGarmentName(file.name.replace(/\.[^.]+$/, ''));
                        const reader = new FileReader();
                        reader.onload = () => setCustomGarmentSrc(String(reader.result || ''));
                        reader.readAsDataURL(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => garmentUploadRef.current?.click()}
                      className="w-full py-3 rounded-xl border border-dashed border-[#176B4D]/50 text-xs font-semibold text-[#176B4D] dark:text-[#9BE3C6] hover:bg-[#176B4D]/5"
                    >
                      Upload PNG/JPG Garment Image
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
                    {(garmentSourceTab === 'wardrobe' ? wardrobe : thriftProducts)
                      .slice(0, 12)
                      .map((item) => {
                        const active = selectedGarment?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedGarmentId(item.id)}
                            className={`rounded-xl overflow-hidden border-2 text-left transition-all ${
                              active
                                ? 'border-[#176B4D] ring-2 ring-[#176B4D]/25'
                                : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                          >
                            <FashionImage
                              src={item.image}
                              alt={item.name}
                              className="w-full h-16 object-cover"
                            />
                            <p className="text-[9px] font-semibold truncate p-1 bg-[#F8F7F4] dark:bg-[#121212]">
                              {item.name}
                            </p>
                          </button>
                        );
                      })}
                  </div>
                )}
              </section>

              {/* Step 3: Manual Adjustment Controls */}
              <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-medium flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
                    3. Manual Adjustments
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setOffsetX(0);
                      setOffsetY(0);
                      setScalePct(100);
                      setRotationOffset(0);
                      setOpacityPct(88);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Reset Auto-Fit
                  </button>
                </div>

                {[
                  { id: 'x', label: 'Horizontal Offset', val: offsetX, min: -160, max: 160, unit: 'px', set: setOffsetX },
                  { id: 'y', label: 'Vertical Offset', val: offsetY, min: -180, max: 180, unit: 'px', set: setOffsetY },
                  { id: 's', label: 'Garment Scale', val: scalePct, min: 55, max: 165, unit: '%', set: setScalePct },
                  { id: 'r', label: 'Rotation Tilt', val: rotationOffset, min: -25, max: 25, unit: '°', set: setRotationOffset },
                  { id: 'o', label: 'Blend Opacity', val: opacityPct, min: 45, max: 100, unit: '%', set: setOpacityPct },
                ].map((ctrl) => (
                  <div key={ctrl.id} className="space-y-1">
                    <div className="flex justify-between">
                      <label htmlFor={`tryon-${ctrl.id}`} className="opacity-75">
                        {ctrl.label}
                      </label>
                      <span className="font-mono tabular-nums font-semibold">
                        {ctrl.val}
                        {ctrl.unit}
                      </span>
                    </div>
                    <input
                      id={`tryon-${ctrl.id}`}
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full accent-[#176B4D]"
                    />
                  </div>
                ))}
              </section>
            </aside>

            {/* Right 7 cols: HTML5 Canvas 2D Virtual Clothing Preview + Side-by-Side Comparison + Save */}
            <section className="lg:col-span-7 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    2D Virtual Clothing Preview · HTML Canvas
                  </p>
                  <h2 className="font-editorial text-2xl font-medium">
                    {selectedGarment?.name || 'Select a garment to preview'}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSkeleton((v) => !v)}
                    className="px-3 py-1.5 rounded-lg border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {showSkeleton ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {showSkeleton ? 'Landmarks On' : 'Landmarks Off'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSideBySide((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                      sideBySide
                        ? 'bg-[#176B4D] text-white border-[#176B4D]'
                        : 'border-[#111111]/15 dark:border-[#2E2E2E]'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    Side-by-Side
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveCanvasPreview}
                    className="px-3.5 py-1.5 rounded-lg bg-[#176B4D] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#135A40]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save 2D Preview
                  </button>
                </div>
              </div>

              <div className={`grid gap-4 ${sideBySide ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                {sideBySide && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
                      Original Photo
                    </p>
                    <div className="aspect-[640/840] rounded-2xl overflow-hidden border border-[#111111]/10 dark:border-[#2E2E2E] bg-[#EFECE4] dark:bg-[#121212]">
                      <img
                        src={userPhotoSrc}
                        alt="Original uploaded portrait"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  {sideBySide && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D]">
                      2D Virtual Clothing Preview
                    </p>
                  )}
                  <div className="rounded-2xl overflow-hidden border border-[#111111]/12 dark:border-[#2E2E2E] bg-[#EFECE4] dark:bg-[#121212] max-w-[460px] mx-auto">
                    <canvas
                      ref={canvasRef}
                      width={640}
                      height={840}
                      className="w-full h-auto block"
                      aria-label="2D Virtual Clothing Preview Canvas powered by MediaPipe Pose Landmarker"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] text-xs text-[#5F5F5F] dark:text-[#A3A3A3] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#176B4D] dark:text-[#C5A46D]" />
                <span>
                  <strong>Honest 2D Preview Disclosure:</strong> This studio runs 100% locally in your browser using MediaPipe Pose Landmarker and HTML5 Canvas to align clothing images onto shoulder/waist/hip landmarks. It is a <strong>2D virtual clothing preview</strong> — not 3D cloth physics or photorealistic tailoring simulation.
                </span>
              </div>

              {savedPreviews.length > 0 && (
                <div className="pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E] space-y-2">
                  <p className="text-xs font-semibold">Saved 2D Previews ({savedPreviews.length})</p>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {savedPreviews.map((sp) => (
                      <a
                        key={sp.id}
                        href={sp.dataUrl}
                        download={`${sp.garmentName.replace(/\s+/g, '-')}-2d-preview.png`}
                        className="w-20 shrink-0 rounded-xl overflow-hidden border border-[#111111]/12 dark:border-[#2E2E2E] bg-[#F8F7F4] dark:bg-[#121212]"
                      >
                        <img src={sp.dataUrl} alt={sp.garmentName} className="w-20 h-24 object-cover" />
                        <p className="text-[9px] truncate p-1 font-semibold">{sp.garmentName}</p>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
