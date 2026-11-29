import { useCallback, useEffect, useState } from "react";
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

function GuideImage({
  name,
  label,
}: {
  readonly name: string;
  readonly label: string;
}) {
  const [missing, setMissing] = useState(false);

  return (
    <figure className="flex flex-col gap-1.5 min-w-0">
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
        <div className="rounded-xl border border-[#e6e2f2] bg-[#f4f3f8] overflow-hidden">
          <img
            src={`/guide/${name}.png`}
            alt={`Screenshot: ${label}`}
            loading="lazy"
            onError={() => setMissing(true)}
            className="block w-full h-auto"
          />
        </div>
      )}
      <figcaption className="text-[11px] font-semibold uppercase tracking-wider text-[#9b96b0] text-center">
        {label}
      </figcaption>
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