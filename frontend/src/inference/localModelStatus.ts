export type LocalModelState =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

interface LanguageModelDownloadProgressEvent extends Event {
  readonly loaded: number;
}

interface LanguageModelMonitor {
  addEventListener(
    type: "downloadprogress",
    listener: (event: LanguageModelDownloadProgressEvent) => void,
  ): void;
}

interface LanguageModelSession {
  destroy?: () => void;
}

interface LanguageModelApi {
  availability(): Promise<string>;
  create(options?: {
    monitor?: (monitor: LanguageModelMonitor) => void;
  }): Promise<LanguageModelSession>;
}

function getLanguageModelApi(): LanguageModelApi | null {
  const candidate = (globalThis as { LanguageModel?: Partial<LanguageModelApi> })
    .LanguageModel;
  return typeof candidate?.availability === "function"
    ? (candidate as LanguageModelApi)
    : null;
}

/**
 * Reads Chrome's Prompt API availability. Browsers without `LanguageModel`
 * are treated as unavailable. Never falls back to the retired
 * `ai.languageModel.capabilities()` API.
 */
export async function readLocalModelState(): Promise<LocalModelState> {
  const api = getLanguageModelApi();
  if (!api) return "unavailable";

  try {
    const value = await api.availability();
    if (
      value === "available" ||
      value === "downloadable" ||
      value === "downloading"
    ) {
      return value;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/**
 * Downloads and prepares the local model. Must be called from a user gesture;
 * `create` is invoked before the first await so Chrome keeps the activation.
 */
export async function enableLocalModel(
  onProgress: (fraction: number) => void,
): Promise<void> {
  const api = getLanguageModelApi();
  if (!api) {
    throw new Error("This browser doesn't support the local model.");
  }

  const session = await api.create({
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        const fraction = event.loaded;
        if (typeof fraction !== "number" || !Number.isFinite(fraction)) return;
        onProgress(Math.min(1, Math.max(0, fraction)));
      });
    },
  });

  try {
    session.destroy?.();
  } catch {
    // The model stays downloaded even if the temporary session can't close.
  }
}