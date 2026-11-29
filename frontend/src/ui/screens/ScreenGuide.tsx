import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import {
  readLocalModelState,
  type LocalModelState,
} from "../../inference/localModelStatus";

function CopyAddress({ value }: { readonly value: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      return;
    } catch {
      // Clipboard API can be blocked; fall back to a temporary textarea.
    }

    try {
      const helper = document.createElement("textarea");
      helper.value = value;
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-stretch gap-2">
      <code className="flex-1 min-w-0 flex items-center bg-[#f4f3f8] border border-[#ece8f6] rounded-lg px-3 py-2.5 font-mono text-[11px] sm:text-xs text-[#47445a] overflow-x-auto whitespace-nowrap">
        {value}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy ${value}`}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#e6e2f2] bg-white hover:bg-[#f4f3f8] text-xs font-semibold text-[#5f5c72] hover:text-[#161427] transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined text-[15px]">
          {copied ? "check" : "content_copy"}
        </span>
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}

const ZOOM_LEVELS = [1, 1.5, 2, 3, 4] as const;

function ImageViewer({
  name,
  label,
  onClose,
}: {
  readonly name: string;
  readonly label: string;
  readonly onClose: () => void;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOM_LEVELS[zoomIndex];
  const scrollerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [fitSize, setFitSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const image = imageRef.current;
    if (!scroller || !image) return;

    const measure = () => {
      const { naturalWidth, naturalHeight } = image;
      if (
        !scroller.clientWidth ||
        !scroller.clientHeight ||
        !naturalWidth ||
        !naturalHeight
      )
        return;
      const scale = Math.min(
        scroller.clientWidth / naturalWidth,
        scroller.clientHeight / naturalHeight,
      );
      setFitSize({
        width: naturalWidth * scale,
        height: naturalHeight * scale,
      });
    };

    measure();
    image.addEventListener("load", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => {
      image.removeEventListener("load", measure);
      observer.disconnect();
    };
  }, [name]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enlarged screenshot: ${label}`}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#161427]/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-5xl h-[80vh] max-h-[780px] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#161427] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 text-white border-b border-white/10">
          <span className="min-w-0 truncate text-sm font-semibold">
            {label} screenshot
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setZoomIndex((index) => Math.max(0, index - 1))
              }
              disabled={zoomIndex === 0}
              aria-label="Zoom out"
              className="w-9 h-9 rounded-full flex items-center justify-center border border-white/20 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">
                zoom_out
              </span>
            </button>
            <button
              type="button"
              onClick={() => setZoomIndex(0)}
              aria-label="Reset zoom"
              title="Reset zoom"
              className="min-w-[3.25rem] h-9 px-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold tabular-nums transition-colors cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() =>
                setZoomIndex((index) =>
                  Math.min(ZOOM_LEVELS.length - 1, index + 1),
                )
              }
              disabled={zoomIndex === ZOOM_LEVELS.length - 1}
              aria-label="Zoom in"
              className="w-9 h-9 rounded-full flex items-center justify-center border border-white/20 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">
                zoom_in
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close enlarged screenshot"
              autoFocus
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white text-[#161427] hover:bg-[#f4f3f8] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                close
              </span>
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="flex-1 min-h-0 overflow-auto bg-[#faf9fe] flex"
        >
          <div
            className="m-auto shrink-0"
            style={{
              width: fitSize ? fitSize.width * zoom : "100%",
              height: fitSize ? fitSize.height * zoom : "100%",
              visibility: fitSize ? "visible" : "hidden",
            }}
          >
            <img
              ref={imageRef}
              src={`/guide/${name}.png`}
              alt={`Enlarged screenshot: ${label}`}
              draggable={false}
              className="block w-full h-full select-none"
            />
          </div>
        </div>

        <p className="text-center text-[11px] text-white/70 px-3 py-2 border-t border-white/10">
          Use the zoom buttons to read the details. Press Esc or click outside
          to close.
        </p>
      </div>
    </div>,
    document.body,
  );
}

function GuideImage({
  name,
  label,
}: {
  readonly name: string;
  readonly label: string;
}) {
  const [missing, setMissing] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <figure className="flex flex-col gap-1.5 min-w-0 h-full">
      {missing ? (
        <div className="aspect-[16/10] rounded-xl border border-dashed border-[#d9d3ea] bg-[#faf9fe] flex flex-col items-center justify-center gap-1.5 px-4 text-center">
          <span className="material-symbols-outlined text-[20px] text-[#b3aec6]">
            image
          </span>
          <span className="text-xs font-medium text-[#9b96b0]">
            Screenshot coming
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Enlarge screenshot: ${label}`}
          className="group relative block w-full rounded-xl border border-[#e6e2f2] bg-[#f4f3f8] overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b46e8] focus-visible:ring-offset-2"
        >
          <img
            src={`/guide/${name}.png`}
            alt={`Screenshot: ${label}`}
            loading="lazy"
            onError={() => setMissing(true)}
            className="block w-full h-auto"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 w-7 h-7 rounded-full bg-white/90 border border-[#e6e2f2] shadow-sm flex items-center justify-center text-[#5f5c72]"
          >
            <span className="material-symbols-outlined text-[16px]">
              zoom_in
            </span>
          </span>
        </button>
      )}
      <figcaption className="mt-auto text-[11px] font-semibold uppercase tracking-wider text-[#9b96b0] text-center">
        {label}
      </figcaption>
      {isOpen && (
        <ImageViewer
          name={name}
          label={label}
          onClose={() => setIsOpen(false)}
        />
      )}
    </figure>
  );
}

function StepCard({
  step,
  action,
  children,
}: {
  readonly step: number;
  readonly action: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-[#e6e2f2] shadow-[0_14px_44px_-12px_rgba(22,20,39,0.06)] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="w-7 h-7 mt-0.5 rounded-full bg-[#ede8fc] text-[#5b46e8] text-[13px] font-bold flex items-center justify-center shrink-0">
          {step}
        </span>
        <div className="min-w-0 flex-1 flex flex-col gap-3">
          <h2 className="text-[15px] sm:text-base font-bold text-[#161427] leading-snug">
            <span className="sr-only">Step {step}: </span>
            {action}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}

function ImagePair({ step }: { readonly step: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <GuideImage name={`step${step}-before`} label="Before" />
      <GuideImage name={`step${step}-after`} label="After" />
    </div>
  );
}

const STEP_TEXT = "text-sm text-[#47445a] leading-relaxed";
const UI_LABEL = "font-semibold text-[#161427]";

export default function ScreenGuide() {
  const navigate = useNavigate();
  const [state, setState] = useState<LocalModelState | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const refreshState = () => {
      void readLocalModelState().then((nextState) => {
        if (!cancelled) setState(nextState);
      });
    };

    refreshState();
    window.addEventListener("focus", refreshState);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", refreshState);
    };
  }, []);

  const handleCheckAgain = useCallback(() => {
    if (isChecking) return;
    setIsChecking(true);

    void readLocalModelState()
      .then(setState)
      .finally(() => setIsChecking(false));
  }, [isChecking]);

  const isReady = state === "available";

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9fe] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(91, 70, 232, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(91, 70, 232, 0.06) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0.85) 55%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0.85) 55%, transparent 100%)",
          }}
        />
        <div
          className="absolute left-1/2 top-[32%] -translate-x-1/2 -translate-y-1/2 w-[780px] h-[440px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(91, 70, 232, 0.08) 0%, rgba(237, 232, 252, 0.24) 45%, transparent 72%)",
          }}
        />
      </div>

      <Header activeStep={1} minimal />

      <main className="relative z-10 flex-1 px-4 sm:px-6 pt-24 pb-12">
        <div className="w-full max-w-[720px] mx-auto">
          <div className="flex items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5f5c72] hover:text-[#161427] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_back
              </span>
              Back
            </button>
            <div
              role="status"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#e2dfec] shadow-sm text-xs font-medium text-[#5f5c72] shrink-0"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isReady ? "bg-[#22c55e]" : "bg-[#f59e0b]"
                }`}
              />
              {isReady ? "Local model online" : "Set up local model"}
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#161427] tracking-tight leading-[1.1]">
            Set up your private helper
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5f5c72] leading-relaxed">
            This takes about 10 minutes, and you only do it once. After this,
            your private details get hidden on your own computer before
            anything goes online.
          </p>

          {isReady && (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm font-semibold text-[#166534] leading-relaxed flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0">
                  check_circle
                </span>
                You're all set! Go back and write your letter.
              </p>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="shrink-0 px-4 py-2 rounded-xl bg-[#5b46e8] hover:bg-[#4f3bd4] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Back to Paste
              </button>
            </div>
          )}

          <section className="mt-6 rounded-2xl border border-[#e6e2f2] bg-[#f4f3f8] p-5 sm:p-6">
            <h2 className="text-sm font-bold text-[#161427]">
              Before you start
            </h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="material-symbols-outlined text-[17px] text-[#5b46e8] mt-0.5 shrink-0">
                  check
                </span>
                <span>
                  Use a <strong className={UI_LABEL}>laptop or desktop</strong>{" "}
                  &mdash; not a phone or tablet.
                </span>
              </li>
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="material-symbols-outlined text-[17px] text-[#5b46e8] mt-0.5 shrink-0">
                  check
                </span>
                <span>
                  Use{" "}
                  <strong className={UI_LABEL}>Google Chrome</strong>. Open this
                  page in Chrome.
                </span>
              </li>
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="material-symbols-outlined text-[17px] text-[#5b46e8] mt-0.5 shrink-0">
                  check
                </span>
                <span>
                  Have about{" "}
                  <strong className={UI_LABEL}>22 GB of free space</strong> and
                  normal Wi-Fi &mdash; this is a big download onto your own
                  computer.
                </span>
              </li>
            </ul>
          </section>

          <div className="mt-5 flex flex-col gap-4">
            <StepCard step={1} action="Update Chrome">
              <p className={STEP_TEXT}>
                Open Chrome&rsquo;s menu &mdash; the three dots in the top-right
                corner &mdash; then click{" "}
                <strong className={UI_LABEL}>Help &gt; About Google Chrome</strong>.
                Chrome checks for updates on its own. If it finds one, click{" "}
                <strong className={UI_LABEL}>Relaunch</strong>.
              </p>
              <ImagePair step={1} />
            </StepCard>

            <StepCard step={2} action="Try the easy way first">
              <p className={STEP_TEXT}>
                Click <strong className={UI_LABEL}>Set up local model</strong> in
                the top-right corner, then click{" "}
                <strong className={UI_LABEL}>Enable local model</strong>. If a
                progress bar appears, you&rsquo;re downloading &mdash; skip to
                Step 6. If not, go to Step 3.
              </p>
              <p className={STEP_TEXT}>It&rsquo;s just two switches.</p>
              <ImagePair step={2} />
            </StepCard>

            <StepCard
              step={3}
              action="Open Chrome's settings page and flip the first switch"
            >
              <p className={STEP_TEXT}>
                Open a new tab, click{" "}
                <strong className={UI_LABEL}>Copy</strong>, then paste the
                address into the address bar and press Enter. You may see an
                experimental warning &mdash; that&rsquo;s normal.
              </p>
              <p className={STEP_TEXT}>
                Find{" "}
                <strong className={UI_LABEL}>
                  Optimization Guide On Device Model
                </strong>{" "}
                and choose{" "}
                <strong className={UI_LABEL}>
                  Enabled BypassPerfRequirement
                </strong>
                . Don&rsquo;t restart yet.
              </p>
              <CopyAddress value="chrome://flags/#optimization-guide-on-device-model" />
              <ImagePair step={3} />
            </StepCard>

            <StepCard step={4} action="Flip the second switch">
              <p className={STEP_TEXT}>
                Open a new tab, copy and paste this address, and press Enter.
              </p>
              <CopyAddress value="chrome://flags/#prompt-api-for-gemini-nano" />
              <p className={STEP_TEXT}>
                Find{" "}
                <strong className={UI_LABEL}>
                  Prompt API for Gemini Nano
                </strong>{" "}
                and choose <strong className={UI_LABEL}>Enabled</strong>.
              </p>
              <ImagePair step={4} />
            </StepCard>

            <StepCard step={5} action="Restart Chrome">
              <p className={STEP_TEXT}>
                Click the blue{" "}
                <strong className={UI_LABEL}>Relaunch</strong> button in the
                bottom-right corner. Your tabs will come back.
              </p>
              <p className={STEP_TEXT}>
                If you don&rsquo;t see the button, close Chrome completely and
                open it again.
              </p>
              <div className="grid grid-cols-1 gap-3 max-w-[420px]">
                <GuideImage name="step5-relaunch" label="Relaunch button" />
              </div>
            </StepCard>

            <StepCard step={6} action="Download the helper">
              <p className={STEP_TEXT}>
                Open Letterlock, click{" "}
                <strong className={UI_LABEL}>Set up local model</strong>, then
                click <strong className={UI_LABEL}>Enable local model</strong>.
                Wait for the download to finish.
              </p>
              <p className={STEP_TEXT}>
                Keep this tab open and keep your computer awake.
              </p>
              <ImagePair step={6} />
            </StepCard>

            <StepCard step={7} action="You're done!">
              <p className={STEP_TEXT}>
                The dot in the top-right corner turns green and says{" "}
                <strong className={UI_LABEL}>Local model online</strong>. Go
                back and write your letter.
              </p>
              <div className="grid grid-cols-1 gap-3 max-w-[420px]">
                <GuideImage name="step7-done" label="Done" />
              </div>
            </StepCard>
          </div>

          <section className="mt-5 bg-white rounded-2xl border border-[#e6e2f2] shadow-[0_14px_44px_-12px_rgba(22,20,39,0.06)] p-5 sm:p-6">
            <h2 className="text-sm font-bold text-[#161427]">Still stuck?</h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#9b96b0] mt-2 shrink-0" />
                <span>
                  Click <strong className={UI_LABEL}>Check again</strong> below.
                  It re-checks whether the model is ready.
                </span>
              </li>
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#9b96b0] mt-2 shrink-0" />
                <span>
                  Make sure your computer has about{" "}
                  <strong className={UI_LABEL}>22 GB of free space</strong>.
                </span>
              </li>
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#9b96b0] mt-2 shrink-0" />
                <span>
                  Open this page, find{" "}
                  <strong className={UI_LABEL}>
                    Optimization Guide On Device Model
                  </strong>
                  , click{" "}
                  <strong className={UI_LABEL}>Check for update</strong>, then
                  click <strong className={UI_LABEL}>Check again</strong>.
                  <span className="block mt-2">
                    <CopyAddress value="chrome://components" />
                  </span>
                </span>
              </li>
              <li className={`${STEP_TEXT} flex items-start gap-2.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#9b96b0] mt-2 shrink-0" />
                <span>
                  If it still can&rsquo;t run, it&rsquo;s the computer. Older
                  computers and all phones can&rsquo;t run it. Try another laptop
                  with Chrome.
                </span>
              </li>
            </ul>
          </section>

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={handleCheckAgain}
              disabled={isChecking}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#e6e2f2] bg-white hover:bg-[#f4f3f8] text-sm font-semibold text-[#5f5c72] hover:text-[#161427] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <span className="material-symbols-outlined text-[17px]">
                refresh
              </span>
              {isChecking ? "Checking..." : "Check again"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}