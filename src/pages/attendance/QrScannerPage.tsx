import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import toast from 'react-hot-toast';
import { attendanceApi, type AttendanceLocationDto, type DynamicQrScanResult } from '../../api/endpoints';
import { Camera, ScanLine, SwitchCamera } from 'lucide-react';

type ScanHistoryItem = DynamicQrScanResult & { at: number };

export default function QrScannerPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const scanningRef = useRef(false);
  const isProcessing = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState<DynamicQrScanResult | null>(null);
  const [error, setError] = useState('');
  const [locations, setLocations] = useState<AttendanceLocationDto[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<number | ''>('');
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [flashOk, setFlashOk] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  useEffect(() => {
    attendanceApi.dynamicQr
      .locations()
      .then((r) => setLocations(r.data))
      .catch(() => setLocations([]));
  }, []);

  const stopCamera = useCallback(() => {
    scanningRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  const scanLoop = useCallback(() => {
    if (!scanningRef.current || !videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(scanLoop);
      return;
    }
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });

    if (code?.data && !isProcessing.current) {
      isProcessing.current = true;
      void processToken(code.data).finally(() => {
        window.setTimeout(() => {
          isProcessing.current = false;
        }, 3000);
      });
    }
    rafRef.current = requestAnimationFrame(scanLoop);
  }, []);

  const processToken = async (token: string) => {
    setError('');
    let lat: number | undefined;
    let lon: number | undefined;
    const loc = locations.find((l) => l.id === selectedLocation && l.latitude != null && l.longitude != null);
    if (loc) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000 });
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } catch {
        toast.error('Location access needed for this site.');
        setError('GPS required for the selected location.');
        return;
      }
    }

    try {
      const res = await attendanceApi.dynamicQr.scan({
        token: token.trim(),
        locationId: selectedLocation === '' ? undefined : Number(selectedLocation),
        latitude: lat,
        longitude: lon,
      });
      setLastResult(res.data);
      setHistory((h) => [{ ...res.data, at: Date.now() }, ...h].slice(0, 5));
      setFlashOk(true);
      window.setTimeout(() => setFlashOk(false), 600);
      toast.success(res.data.message || 'Scan OK');
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Invalid or expired QR';
      setError(msg);
      toast.error(msg);
    }
  };

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      scanningRef.current = true;
      setScanning(true);
      scanLoop();
    } catch {
      toast.error('Camera permission denied or unavailable.');
      setError('Could not start camera.');
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const toggleCameraFace = async () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (scanningRef.current) {
      stopCamera();
      await startCamera(next);
    }
  };

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?';

  return (
    <div className="relative w-full max-w-[min(100%,1600px)] px-4 pb-20 pt-2 motion-safe:animate-fade-up sm:px-8 lg:px-12 xl:px-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 min-h-[32vh] rounded-b-[3rem] bg-gradient-to-br from-slate-900/5 via-emerald-500/5 to-cyan-500/10 dark:from-slate-950 dark:via-emerald-950/30"
        aria-hidden
      />

      <header className="relative mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-emerald-800 dark:text-emerald-300">
          <ScanLine className="h-3.5 w-3.5" />
          Live scanner
        </div>
        <h1 className="mt-4 bg-gradient-to-r from-slate-900 to-emerald-800 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent dark:from-white dark:to-emerald-200 sm:text-4xl">
          Scan intern QR
        </h1>
        <p className="mt-2 max-w-3xl text-base text-[var(--text-muted)]">
          Point the camera at the intern&apos;s on-screen QR. The frame pulses until a code is read — success flashes green.
        </p>
      </header>

      <div className="relative mb-8 w-full max-w-2xl motion-safe:animate-fade-in motion-safe:delay-75">
        <label className="block text-sm font-semibold text-[var(--text-secondary)]">Location (optional)</label>
        <select
          className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[var(--text-primary)] shadow-sm transition hover:border-emerald-500/40 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          value={selectedLocation}
          onChange={(e) => setSelectedLocation(e.target.value === '' ? '' : Number(e.target.value))}
        >
          <option value="">— None —</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {/* Full-width camera stage */}
      <div className="relative w-full motion-safe:animate-fade-up motion-safe:delay-100">
        <div
          className={`relative w-full overflow-hidden rounded-[2rem] bg-black shadow-2xl ring-1 ring-white/10 transition-shadow duration-500 ${
            flashOk ? 'ring-4 ring-emerald-400/60 shadow-emerald-500/20' : ''
          }`}
          style={{ aspectRatio: '16 / 10', minHeight: 'min(55vh, 640px)', maxHeight: 'min(72vh, 900px)' }}
        >
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            playsInline
            muted
          />
          {/* Scan overlay */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/50 via-transparent to-black/20">
            <div className="relative aspect-square w-[min(55vmin,420px)] max-w-[85%]">
              <div
                className={`absolute inset-0 rounded-2xl border-2 transition-all duration-300 ${
                  flashOk ? 'border-emerald-400 shadow-[0_0_40px_rgba(52,211,153,0.45)]' : 'border-white/80 shadow-[0_0_0_1px_rgba(255,255,255,0.15)]'
                } motion-safe:animate-pulse`}
              />
              {/* corners */}
              <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-emerald-400 motion-safe:animate-pulse" />
              <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-emerald-400 motion-safe:animate-pulse" />
              <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-emerald-400 motion-safe:animate-pulse" />
              <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-emerald-400 motion-safe:animate-pulse" />
              <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-2xl">
                <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent motion-safe:animate-scan-sweep" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-6 flex flex-wrap gap-4 motion-safe:animate-fade-in motion-safe:delay-150">
        {!scanning ? (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-lg font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:scale-[1.02] hover:bg-emerald-500 active:scale-[0.98]"
          >
            <Camera className="h-5 w-5" />
            Start camera
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-8 py-3.5 text-lg font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface2)]"
          >
            Stop
          </button>
        )}
        <button
          type="button"
          onClick={() => void toggleCameraFace()}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-6 py-3.5 text-[var(--text-primary)] transition hover:border-emerald-500/40"
        >
          <SwitchCamera className="h-5 w-5" />
          Switch camera
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      )}

      {lastResult && (
        <div className="mt-10 w-full rounded-[2rem] border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] to-[var(--surface2)] p-6 shadow-xl motion-safe:animate-fade-up sm:p-8">
          <div className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-bold text-white shadow-lg">
              {initials(lastResult.internName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold text-[var(--text-primary)]">{lastResult.internName}</span>
                <span className="text-sm text-[var(--text-muted)]">#{lastResult.internId}</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    lastResult.action === 'CHECK_IN' ? 'bg-emerald-600/15 text-emerald-700' : 'bg-sky-600/15 text-sky-700'
                  }`}
                >
                  {lastResult.action.replace('_', ' ')}
                </span>
                {lastResult.lateMinutes != null && lastResult.lateMinutes > 0 && (
                  <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700">
                    LATE — {lastResult.lateMinutes} min
                  </span>
                )}
              </div>
              <p className="mt-2 text-[var(--text-secondary)]">{lastResult.message}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{lastResult.time}</p>
              {lastResult.action === 'CHECK_OUT' && lastResult.durationMinutes != null && (
                <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                  Session: {Math.floor(lastResult.durationMinutes / 60)}h {lastResult.durationMinutes % 60}min
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-6 w-full motion-safe:animate-fade-in">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">Recent scans</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {history.map((h, i) => (
              <li
                key={`${h.at}-${i}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text-secondary)] shadow-sm transition hover:border-emerald-500/30"
              >
                <span className="font-semibold text-[var(--text-primary)]">{h.internName}</span> — {h.action}{' '}
                <span className="text-[var(--text-muted)]">{new Date(h.at).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
