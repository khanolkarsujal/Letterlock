import { useEffect, useState } from "react";
import {
  enableLocalModel,
  readLocalModelState,
  type LocalModelState,
} from "../../inference/localModelStatus";

interface LocalModelSetupModalProps {
  readonly state: LocalModelState;
  readonly onClose: () => void;
  readonly onStateChange: (state: LocalModelState) => void;
}

type Phase = "idle" | "downloading" | "error";

const SETUP_STEPS = [
  "Use Chrome on a laptop or desktop.",
  "Free up about 22 GB of free space.",
  "Click the button below and wait for the download.",
] as const;

const SETUP_ERROR =
  "The local model didn't finish setting up. Check the troubleshooting steps below, then try again.";

const READY_BUT_NOT_AVAILABLE =
  "The download finished, but the model isn't ready yet. Wait a minute, then check again.";

export default function LocalModelSetupModal({
  state,
  onClose,
  onStateChange,
}: LocalModelSetupModalProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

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

  const handleEnable = () => {
    if (phase === "downloading") return;
    setPhase("downloading");
    setProgress(0);
    setErrorMessage(null);

    void (async () => {
      try {
        await enableLocalModel((fraction) => setProgress(fraction));
        const nextState = await readLocalModelState();
        onStateChange(nextState);
        setPhase(nextState === "available" ? "idle" : "error");
        if (nextState !== "available") {
          setErrorMessage(READY_BUT_NOT_AVAILABLE);
        }
      } catch {
        setPhase("error");
        setErrorMessage(SETUP_ERROR);
      }
    })();
  };

  const handleCheckAgain = () => {
    if (isChecking) return;
    setIsChecking(true);

    void (async () => {
      try {
        const nextState = await readLocalModelState();
        onStateChange(nextState);
        setErrorMessage(null);
        setPhase("idle");
      } finally {
        setIsChecking(false);
      }
    })();
  };

  const isDownloading = phase === "downloading";
  const isError = phase === "error";
  const isOnline = !isDownloading && !isError && state === "available";
  const isUnavailable = !isDownloading && !isError && state === "unavailable";
  const percent = Math.round(progress * 100);

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#faf9fe]/85 backdrop-blur-[4px]">
      <div className="min-h-full flex items-start sm:items-center justify-center px-4 sm:px-6 py-10">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="local-model-modal-title"
          className="relative w-full max-w-[560px] bg-white rounded-2xl border border-[#e6e2f2] shadow-[0_24px_60px_-15px_rgba(91,70,232,0.14)] p-6 sm:p-8 flex flex-col gap-4"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            autoFocus
            className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-[#78767d] hover:text-[#161427] hover:bg-[#f4f3f8] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>

          <div className="flex flex-col gap-1.5 px-8 text-center">
            <h2
              id="local-model-modal-title"
              className="text-xl sm:text-2xl font-bold text-[#161427] tracking-tight"
            >
              Set up your private local model
            </h2>
            <p className="text-sm text-[#5f5c72] leading-relaxed">
              Your real details stay on your device.
            </p>
          </div>

          {isDownloading ? (
            <div className="flex flex-col gap-2.5 py-1">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 h-2 bg-[#f0edf8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#5b46e8] rounded-full transition-all duration-200 ease-out"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-[#5b46e8] shrink-0 tabular-nums">
                  {percent}%
                </span>
              </div>
              <p className="text-xs text-[#78767d] leading-relaxed text-center">
                Downloading the local model. Keep this tab open.
              </p>
            </div>
          ) : isOnline ? (
            <>
              <div className="flex flex-col items-center text-center gap-3 py-2">
                <div className="w-12 h-12 rounded-2xl bg-[#ede8fc] text-[#5b46e8] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">
                    check_circle
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#161427] leading-relaxed">
                  Local model is online, you can use the service now.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-xl bg-[#5b46e8] hover:bg-[#4f3bd4] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            </>
          ) : isUnavailable ? (
            <>
              <div className="rounded-xl bg-[#faf9fe] border border-[#ece8f6] px-4 py-3.5 text-sm text-[#5f5c72] leading-relaxed">
                This device can't run the local model (needs desktop Chrome and
                about 22 GB free space).
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCheckAgain}
                  disabled={isChecking}
                  className="text-xs sm:text-[13px] font-medium text-[#5b46e8] hover:text-[#4f3bd4] underline underline-offset-4 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-wait"
                >
                  {isChecking ? "Checking..." : "Check again"}
                </button>
              </div>
            </>
          ) : (
            <>
              <ol className="flex flex-col gap-3 py-1">
                {SETUP_STEPS.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 text-sm text-[#47445a]"
                  >
                    <span className="w-5 h-5 mt-0.5 rounded-full bg-[#ede8fc] text-[#5b46e8] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>
                    <span className="font-medium leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              {isError && errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] p-3 text-xs text-[#b91c1c] leading-relaxed"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0">
                    error_outline
                  </span>
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleEnable}
                className="w-full h-12 rounded-xl bg-[#5b46e8] hover:bg-[#4f3bd4] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {isError ? "Try again" : "Enable local model"}
              </button>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCheckAgain}
                  disabled={isChecking}
                  className="text-xs sm:text-[13px] font-medium text-[#5b46e8] hover:text-[#4f3bd4] underline underline-offset-4 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-wait"
                >
                  {isChecking ? "Checking..." : "Check again"}
                </button>
              </div>
            </>
          )}

          {!isDownloading && !isOnline && (
            <div className="pt-3 border-t border-[#f0edf8]">
              <button
                type="button"
                onClick={() => setShowTroubleshooting((value) => !value)}
                aria-expanded={showTroubleshooting}
                className="text-xs font-medium text-[#78767d] hover:text-[#161427] flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Not working? See troubleshooting</span>
                <span className="material-symbols-outlined text-[15px]">
                  {showTroubleshooting ? "expand_less" : "expand_more"}
                </span>
              </button>

              {showTroubleshooting && (
                <div className="mt-3 flex flex-col gap-2.5 text-xs text-[#5f5c72] leading-relaxed">
                  <p>
                    1. Update Chrome: open{" "}
                    <code className="font-mono text-[11px] bg-[#f4f3f8] text-[#47445a] px-1.5 py-0.5 rounded">
                      chrome://settings/help
                    </code>{" "}
                    and install any available update.
                  </p>
                  <p>
                    2. Open{" "}
                    <code className="font-mono text-[11px] bg-[#f4f3f8] text-[#47445a] px-1.5 py-0.5 rounded">
                      chrome://flags/#optimization-guide-on-device-model
                    </code>{" "}
                    and choose{" "}
                    <strong className="font-semibold text-[#161427]">
                      Enabled BypassPerfRequirement
                    </strong>
                    .
                  </p>
                  <p>
                    3. Open{" "}
                    <code className="font-mono text-[11px] bg-[#f4f3f8] text-[#47445a] px-1.5 py-0.5 rounded">
                      chrome://flags/#prompt-api-for-gemini-nano
                    </code>
                    , choose{" "}
                    <strong className="font-semibold text-[#161427]">
                      Enabled
                    </strong>
                    , then click{" "}
                    <strong className="font-semibold text-[#161427]">
                      Relaunch
                    </strong>
                    .
                  </p>
                  <p>
                    4. Check the model status at{" "}
                    <code className="font-mono text-[11px] bg-[#f4f3f8] text-[#47445a] px-1.5 py-0.5 rounded">
                      chrome://on-device-internals
                    </code>
                    .
                  </p>
                  <p>
                    5. Phones and devices with little free space can't run it.
                    Letterlock still works in Basic privacy mode.
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="text-xs text-[#78767d] text-center leading-relaxed border-t border-[#f0edf8] pt-3">
            Your real names, addresses, phone numbers and amounts never leave
            your device. Only placeholders are used to write the letter.
          </p>
        </div>
      </div>
    </div>
  );
}