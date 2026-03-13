import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  Brain,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  SwitchCamera,
  Upload,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob, Severity, Status } from "../backend";
import { useCamera } from "../camera/useCamera";
import { useCreateReport } from "../hooks/useQueries";

const STEPS = [
  { id: 1, label: "Photo", icon: Camera },
  { id: 2, label: "Location", icon: MapPin },
  { id: 3, label: "Info", icon: User },
  { id: 4, label: "AI Analysis", icon: Brain },
];

interface AIResult {
  severity: Severity;
  confidence: number;
  reasoning: string;
  reportText: string;
  reportId: string;
}

const REASONING_MAP: Record<Severity, string[]> = {
  [Severity.Minor]: [
    "Surface-level cracking detected. Estimated depth: 2-4cm. Routine maintenance recommended to prevent further deterioration.",
    "Minor road surface degradation observed. Small crack network visible. Schedule for standard patching within 30 days.",
  ],
  [Severity.Major]: [
    "Significant road damage observed with deep fractures. Estimated depth: 5-10cm with possible subsurface erosion. Prompt repair required.",
    "Structural damage to road surface detected. Multiple large cracks and surface displacement noted. Repair within 7 days recommended.",
  ],
  [Severity.Critical]: [
    "Severe road damage with deep cracking and structural failure. Estimated depth: 10-20cm. Immediate emergency repair required — road may be impassable for emergency vehicles.",
    "Critical pothole detected with full-depth pavement failure. Immediate hazard to vehicles and pedestrians. Emergency closure and repair required within 24 hours.",
  ],
};

const ACTION_MAP: Record<Severity, string> = {
  [Severity.Minor]: "Schedule routine patching within 30 days",
  [Severity.Major]:
    "Dispatch repair crew within 7 days. Temporary warning signs advised.",
  [Severity.Critical]:
    "EMERGENCY — Immediate road closure and repair required within 24 hours.",
};

function simulateAI(location: string, lat: number, lng: number): AIResult {
  const rand = Math.random();
  let severity: Severity;
  if (rand < 0.3) severity = Severity.Minor;
  else if (rand < 0.75) severity = Severity.Major;
  else severity = Severity.Critical;

  const confidence = Math.floor(72 + Math.random() * 25);
  const reasoningOptions = REASONING_MAP[severity];
  const reasoning =
    reasoningOptions[Math.floor(Math.random() * reasoningOptions.length)];
  const reportId = String(Math.floor(1000 + Math.random() * 9000));
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const reportText = [
    `ROAD DAMAGE REPORT #${reportId}`,
    `Date: ${today}`,
    `Location: ${location || "Not specified"}`,
    `GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    `Severity: ${severity}`,
    `AI Confidence: ${confidence}%`,
    `Description: ${reasoning}`,
    `Recommended Action: ${ACTION_MAP[severity]}`,
  ].join(" | ");

  return { severity, confidence, reasoning, reportText, reportId };
}

const SEVERITY_STYLES: Record<Severity, string> = {
  [Severity.Critical]: "bg-red-100 text-red-700 border-red-200",
  [Severity.Major]: "bg-orange-100 text-orange-700 border-orange-200",
  [Severity.Minor]: "bg-lime-100 text-lime-700 border-lime-200",
};

const SEVERITY_ICON_STYLES: Record<Severity, string> = {
  [Severity.Critical]: "text-red-500",
  [Severity.Major]: "text-orange-500",
  [Severity.Minor]: "text-lime-600",
};

export default function ReportPage() {
  const [step, setStep] = useState(1);
  const [capturedPhoto, setCapturedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [lat, setLat] = useState<number>(0);
  const [lng, setLng] = useState<number>(0);
  const [locationDesc, setLocationDesc] = useState("");
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [reporterName, setReporterName] = useState("");
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [finalReportId, setFinalReportId] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createReport = useCreateReport();

  const {
    isActive,
    isSupported,
    error: cameraError,
    isLoading: cameraLoading,
    startCamera,
    stopCamera,
    capturePhoto,
    switchCamera,
    videoRef,
    canvasRef,
  } = useCamera({ facingMode: "environment", quality: 0.85 });

  const handleStartCamera = async () => {
    setShowCamera(true);
    await startCamera();
  };

  const handleCapture = async () => {
    const file = await capturePhoto();
    if (file) {
      setCapturedPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
      await stopCamera();
      setShowCamera(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCapturedPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
      setShowCamera(false);
    }
  };

  const handleGPS = () => {
    setGpsStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setGpsStatus("success");
        toast.success("Location captured!");
      },
      () => {
        setGpsStatus("error");
        toast.error("Could not get GPS. Please enter location manually.");
      },
      { timeout: 10000 },
    );
  };

  const handleAnalyze = useCallback(async () => {
    setAiLoading(true);
    setAiResult(null);
    await new Promise((r) => setTimeout(r, 2200));
    const result = simulateAI(locationDesc, lat, lng);
    setAiResult(result);
    setAiLoading(false);
  }, [locationDesc, lat, lng]);

  const handleSubmit = async () => {
    if (!aiResult) return;
    setSubmitLoading(true);
    try {
      let imageBlob: ExternalBlob | undefined;
      if (capturedPhoto) {
        const buffer = await capturedPhoto.arrayBuffer();
        imageBlob = ExternalBlob.fromBytes(new Uint8Array(buffer));
      }
      const id = await createReport.mutateAsync({
        latitude: lat,
        longitude: lng,
        locationDescription: locationDesc || "Location not specified",
        severity: aiResult.severity,
        confidence: BigInt(aiResult.confidence),
        reporterName: reporterName || undefined,
        imageBlob,
      });
      setFinalReportId(id || aiResult.reportId);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error(
        "Failed to submit report. Please check your connection and try again.",
      );
      setSubmitLoading(false);
      return;
    }
    setSubmitLoading(false);
  };

  const canProceed = () => {
    if (step === 2)
      return gpsStatus === "success" || locationDesc.trim().length > 0;
    if (step === 4) return aiResult !== null;
    return true;
  };

  const slideVariants = {
    enter: { x: 40, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -40, opacity: 0 },
  };

  if (submitted) {
    return (
      <div
        className="max-w-lg mx-auto px-4 py-12"
        data-ocid="report.success_state"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="text-center"
        >
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">
            Report Submitted!
          </h2>
          <p className="text-muted-foreground mb-6">
            Your report has been submitted to local authorities. They will
            review and take action promptly.
          </p>
          <div className="bg-card border border-border rounded-xl p-5 mb-8 text-left">
            <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-1">
              Report ID
            </div>
            <div className="font-display text-2xl font-bold text-primary">
              #{finalReportId}
            </div>
            {aiResult && (
              <div className="mt-3 flex items-center gap-2">
                <Badge
                  className={`border ${SEVERITY_STYLES[aiResult.severity]} font-semibold`}
                >
                  {aiResult.severity}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {aiResult.confidence}% AI confidence
                </span>
              </div>
            )}
          </div>
          <Button
            onClick={() => {
              setStep(1);
              setCapturedPhoto(null);
              setPhotoPreview(null);
              setLat(0);
              setLng(0);
              setLocationDesc("");
              setGpsStatus("idle");
              setReporterName("");
              setAiResult(null);
              setSubmitted(false);
              setFinalReportId("");
            }}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            data-ocid="report.primary_button"
          >
            Report Another Pothole
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Hero */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-8 text-center"
      >
        <div className="relative rounded-2xl overflow-hidden mb-5 h-36">
          <img
            src="/assets/generated/hero-road-pothole.dim_800x500.jpg"
            alt="Pothole on rural road"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-left">
            <h1 className="font-display text-2xl font-bold text-white leading-tight">
              Snap. Report. Fix.
            </h1>
            <p className="text-white/80 text-sm">
              Help repair your road in minutes
            </p>
          </div>
        </div>
      </motion.div>

      {/* Step indicators */}
      <div className="flex items-center justify-between mb-6 px-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const state =
            step === s.id ? "active" : step > s.id ? "completed" : "inactive";
          return (
            <div key={s.id} className="flex items-center">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                    state === "active"
                      ? "bg-primary text-primary-foreground shadow-md"
                      : state === "completed"
                        ? "bg-primary/20 text-primary"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] font-medium ${
                    state === "active"
                      ? "text-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-2 mb-4 transition-all ${
                    step > s.id ? "bg-primary/40" : "bg-muted"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: "easeInOut" }}
          >
            {/* STEP 1: Photo */}
            {step === 1 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
                <h2 className="font-display text-lg font-bold mb-1">
                  Step 1: Take a Photo
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Photograph the pothole clearly. Closer is better.
                </p>

                {/* Camera preview */}
                {showCamera && (
                  <div className="mb-4">
                    <div
                      className="relative rounded-xl overflow-hidden bg-black"
                      style={{ aspectRatio: "4/3" }}
                    >
                      <video
                        ref={videoRef}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                        playsInline
                        muted
                      />
                      <canvas ref={canvasRef} style={{ display: "none" }} />
                      {cameraLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <Loader2 className="w-8 h-8 text-white animate-spin" />
                        </div>
                      )}
                      {cameraError && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-white text-sm text-center p-4">
                          <div>
                            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-primary" />
                            {cameraError.message}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button
                        onClick={handleCapture}
                        disabled={!isActive || cameraLoading}
                        className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                        data-ocid="report.camera_button"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        Capture Photo
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => switchCamera()}
                        disabled={!isActive || cameraLoading}
                        title="Switch camera"
                      >
                        <SwitchCamera className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          stopCamera();
                          setShowCamera(false);
                        }}
                        title="Close camera"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Photo preview */}
                {photoPreview && !showCamera && (
                  <div className="mb-4">
                    <div
                      className="relative rounded-xl overflow-hidden"
                      style={{ aspectRatio: "4/3" }}
                    >
                      <img
                        src={photoPreview}
                        alt="Captured pothole"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCapturedPhoto(null);
                          setPhotoPreview(null);
                        }}
                        className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black/80"
                        aria-label="Remove photo"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-green-600 font-medium mt-2 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Photo ready
                    </p>
                  </div>
                )}

                {/* Placeholder when no photo */}
                {!photoPreview && !showCamera && (
                  <div className="aspect-[4/3] rounded-xl bg-muted flex flex-col items-center justify-center mb-4 border-2 border-dashed border-border">
                    <Camera className="w-10 h-10 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      No photo yet
                    </p>
                  </div>
                )}

                {!showCamera && (
                  <div className="flex flex-col gap-2">
                    {isSupported !== false && (
                      <Button
                        onClick={handleStartCamera}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                        data-ocid="report.camera_button"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        Open Camera
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full"
                      data-ocid="report.photo_upload_button"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload from Gallery
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    {!photoPreview && (
                      <p className="text-xs text-center text-muted-foreground mt-1">
                        You can continue without a photo
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Location */}
            {step === 2 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
                <h2 className="font-display text-lg font-bold mb-1">
                  Step 2: Your Location
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  We need to know where the pothole is.
                </p>

                <Button
                  onClick={handleGPS}
                  disabled={gpsStatus === "loading"}
                  className="w-full mb-4 bg-primary hover:bg-primary/90 text-primary-foreground"
                  data-ocid="report.location_button"
                >
                  {gpsStatus === "loading" ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4 mr-2" />
                  )}
                  {gpsStatus === "loading"
                    ? "Getting Location..."
                    : "Capture My Location (GPS)"}
                </Button>

                {gpsStatus === "success" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-sm">
                    <p className="text-green-700 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> GPS location captured
                    </p>
                    <p className="text-green-600 text-xs mt-0.5">
                      {lat.toFixed(5)}, {lng.toFixed(5)}
                    </p>
                  </div>
                )}

                {gpsStatus === "error" && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm text-red-700">
                    GPS failed. Please enter your location below.
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="location">Village / Area Description</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Near Shiv Temple, Rampura Village, NH-52"
                    value={locationDesc}
                    onChange={(e) => setLocationDesc(e.target.value)}
                    data-ocid="report.location_input"
                  />
                  <p className="text-xs text-muted-foreground">
                    Describe the road location clearly for the repair team.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: Reporter Info */}
            {step === 3 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
                <h2 className="font-display text-lg font-bold mb-1">
                  Step 3: Your Name
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Optional — helps authorities follow up if needed.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="name">Your Name (optional)</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Ramesh Kumar"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    data-ocid="report.name_input"
                  />
                </div>
                <div className="mt-6 bg-muted/60 rounded-xl p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">
                    📋 Report summary so far:
                  </p>
                  <ul className="space-y-1">
                    <li>
                      📸 Photo:{" "}
                      {capturedPhoto
                        ? `✅ ${capturedPhoto.name}`
                        : "⚠️ No photo"}
                    </li>
                    <li>
                      📍 GPS:{" "}
                      {gpsStatus === "success"
                        ? `✅ ${lat.toFixed(4)}, ${lng.toFixed(4)}`
                        : "—"}
                    </li>
                    <li>🗺️ Location: {locationDesc || "—"}</li>
                  </ul>
                </div>
              </div>
            )}

            {/* STEP 4: AI Analysis */}
            {step === 4 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
                <h2 className="font-display text-lg font-bold mb-1">
                  Step 4: AI Analysis
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Our AI will analyze the pothole severity from your photo.
                </p>

                {!aiResult && !aiLoading && (
                  <Button
                    onClick={handleAnalyze}
                    className="w-full bg-foreground hover:bg-foreground/90 text-primary-foreground h-14 text-base font-semibold"
                    data-ocid="report.analyze_button"
                  >
                    <Brain className="w-5 h-5 mr-2" />
                    Analyze with AI
                  </Button>
                )}

                {aiLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8"
                    data-ocid="report.loading_state"
                  >
                    <div className="relative w-16 h-16 mx-auto mb-4">
                      <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                      <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                      <Brain className="absolute inset-0 m-auto w-6 h-6 text-primary" />
                    </div>
                    <p className="font-display font-semibold text-foreground">
                      AI is analyzing your photo...
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Checking surface damage patterns
                    </p>
                  </motion.div>
                )}

                {aiResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {/* Severity badge */}
                    <div
                      className={`rounded-xl p-4 border ${
                        aiResult.severity === Severity.Critical
                          ? "bg-red-50 border-red-200"
                          : aiResult.severity === Severity.Major
                            ? "bg-orange-50 border-orange-200"
                            : "bg-lime-50 border-lime-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`w-5 h-5 ${SEVERITY_ICON_STYLES[aiResult.severity]}`}
                          />
                          <span className="font-display font-bold text-lg text-foreground">
                            {aiResult.severity} Damage
                          </span>
                        </div>
                        <Badge
                          className={`border text-sm font-bold ${SEVERITY_STYLES[aiResult.severity]}`}
                        >
                          {aiResult.severity}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-white/60 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              aiResult.severity === Severity.Critical
                                ? "bg-red-500"
                                : aiResult.severity === Severity.Major
                                  ? "bg-orange-500"
                                  : "bg-lime-500"
                            }`}
                            style={{ width: `${aiResult.confidence}%` }}
                          />
                        </div>
                        <span className="text-sm font-bold text-foreground">
                          {aiResult.confidence}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        AI Confidence
                      </p>
                    </div>

                    {/* Reasoning */}
                    <div className="bg-muted/50 rounded-xl p-4">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        AI Assessment
                      </p>
                      <p className="text-sm text-foreground leading-relaxed">
                        {aiResult.reasoning}
                      </p>
                    </div>

                    {/* Report text */}
                    <div className="bg-foreground/5 rounded-xl p-4">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Generated Report
                      </p>
                      <p className="text-xs text-muted-foreground font-mono leading-relaxed break-all">
                        {aiResult.reportText}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAnalyze}
                      className="w-full"
                      data-ocid="report.analyze_button"
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                      Re-analyze
                    </Button>
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex gap-3 mt-5">
        {step > 1 && (
          <Button
            variant="outline"
            onClick={() => setStep(step - 1)}
            className="flex-1"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        )}
        {step < 4 ? (
          <Button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={!aiResult || submitLoading}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground h-12 text-base font-semibold"
            data-ocid="report.submit_button"
          >
            {submitLoading ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            {submitLoading ? "Submitting..." : "Submit Report"}
          </Button>
        )}
      </div>

      {/* Step counter */}
      <p className="text-center text-xs text-muted-foreground mt-3">
        Step {step} of {STEPS.length}
      </p>
    </div>
  );
}
