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
  prompt?: (text: string) => Promise<string>;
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

const VERIFY_TIMEOUT_MS = 20_000;

/**
 * Confirms the local model is truly active by creating a session and running
 * a one-word prompt. A model that Chrome merely reports as `available` is not
 * accepted until it can actually answer.
 */
export async function verifyLocalModelActive(): Promise<boolean> {
  const api = getLanguageModelApi();
  if (!api) return false;

  try {
    if ((await api.availability()) !== "available") return false;

    const session = await api.create();
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      if (typeof session.prompt !== "function") return false;

      const answer = await Promise.race([
        session.prompt("Reply with the single word: ready."),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("VERIFY_TIMEOUT")),
            VERIFY_TIMEOUT_MS,
          );
        }),
      ]);

      return typeof answer === "string" && answer.trim().length > 0;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      try {
        session.destroy?.();
      } catch {
        // The download stays on disk even if the temporary session can't close.
      }
    }
  } catch {
    return false;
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