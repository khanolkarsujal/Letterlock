import { afterEach, describe, expect, it, vi } from "vitest";
import {
  enableLocalModel,
  readLocalModelState,
  verifyLocalModelActive,
} from "../src/inference/localModelStatus";

type ProgressListener = (event: { loaded: number }) => void;

interface CreateOptions {
  monitor?: (monitor: {
    addEventListener: (type: string, listener: ProgressListener) => void;
  }) => void;
}

function stubAvailability(availability: () => Promise<string>) {
  vi.stubGlobal("LanguageModel", { availability, create: vi.fn() });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readLocalModelState", () => {
  it("treats a missing LanguageModel global as unavailable", async () => {
    vi.stubGlobal("LanguageModel", undefined);

    await expect(readLocalModelState()).resolves.toBe("unavailable");
  });

  it.each(["available", "downloadable", "downloading"] as const)(
    "returns %s from LanguageModel.availability()",
    async (expected) => {
      stubAvailability(async () => expected);

      await expect(readLocalModelState()).resolves.toBe(expected);
    },
  );

  it("maps unknown availability values to unavailable", async () => {
    stubAvailability(async () => "readily");

    await expect(readLocalModelState()).resolves.toBe("unavailable");
  });

  it("maps availability errors to unavailable", async () => {
    stubAvailability(async () => {
      throw new Error("boom");
    });

    await expect(readLocalModelState()).resolves.toBe("unavailable");
  });

  it("does not use the retired capabilities() API", async () => {
    const capabilities = vi.fn();
    vi.stubGlobal("LanguageModel", { capabilities });

    await expect(readLocalModelState()).resolves.toBe("unavailable");
    expect(capabilities).not.toHaveBeenCalled();
  });
});

describe("verifyLocalModelActive", () => {
  it("returns false when the browser has no LanguageModel global", async () => {
    vi.stubGlobal("LanguageModel", undefined);

    await expect(verifyLocalModelActive()).resolves.toBe(false);
  });

  it("does not create a session unless the model reports available", async () => {
    const create = vi.fn();
    vi.stubGlobal("LanguageModel", {
      availability: async () => "downloadable",
      create,
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
    expect(create).not.toHaveBeenCalled();
  });

  it("returns false when availability throws", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => {
        throw new Error("boom");
      },
      create: vi.fn(),
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
  });

  it("returns false when a session cannot be created", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: vi.fn(async () => {
        throw new Error("model busy");
      }),
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
  });

  it("accepts the model only after a prompt succeeds, then closes the session", async () => {
    const destroy = vi.fn();
    const prompt = vi.fn(async () => "ready");
    const create = vi.fn(async () => ({ prompt, destroy }));

    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create,
    });

    await expect(verifyLocalModelActive()).resolves.toBe(true);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("rejects a session without a prompt method and still closes it", async () => {
    const destroy = vi.fn();
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: vi.fn(async () => ({ destroy })),
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("rejects an empty prompt answer", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: vi.fn(async () => ({ prompt: async () => "   " })),
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
  });

  it("rejects when the prompt call fails", async () => {
    const destroy = vi.fn();
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: vi.fn(async () => ({
        prompt: async () => {
          throw new Error("inference failed");
        },
        destroy,
      })),
    });

    await expect(verifyLocalModelActive()).resolves.toBe(false);
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});

describe("enableLocalModel", () => {
  it("reports clamped download progress and closes the temporary session", async () => {
    const destroy = vi.fn();
    let progressListener: ProgressListener | undefined;

    const create = vi.fn(async (options?: CreateOptions) => {
      options?.monitor?.({
        addEventListener: (type, listener) => {
          if (type === "downloadprogress") progressListener = listener;
        },
      });
      return { destroy };
    });

    vi.stubGlobal("LanguageModel", {
      availability: async () => "downloadable",
      create,
    });

    const fractions: number[] = [];
    const pending = enableLocalModel((fraction) => fractions.push(fraction));

    expect(create).toHaveBeenCalledTimes(1);
    expect(progressListener).toBeTypeOf("function");

    progressListener?.({ loaded: -0.2 });
    progressListener?.({ loaded: 0.45 });
    progressListener?.({ loaded: 1.4 });
    progressListener?.({ loaded: Number.NaN });

    await pending;

    expect(fractions).toEqual([0, 0.45, 1]);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("creates the model synchronously so the user gesture is preserved", () => {
    const create = vi.fn(async () => ({}));
    vi.stubGlobal("LanguageModel", {
      availability: async () => "downloadable",
      create,
    });

    void enableLocalModel(() => {});

    expect(create).toHaveBeenCalledTimes(1);
  });

  it("rejects when the browser has no LanguageModel global", async () => {
    vi.stubGlobal("LanguageModel", undefined);

    await expect(enableLocalModel(() => {})).rejects.toThrow(
      "This browser doesn't support the local model.",
    );
  });

  it("propagates create failures", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "downloadable",
      create: vi.fn(async () => {
        throw new Error("download failed");
      }),
    });

    await expect(enableLocalModel(() => {})).rejects.toThrow("download failed");
  });

  it("does not fail when the session has no destroy method", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "downloadable",
      create: vi.fn(async () => ({})),
    });

    await expect(enableLocalModel(() => {})).resolves.toBeUndefined();
  });
});