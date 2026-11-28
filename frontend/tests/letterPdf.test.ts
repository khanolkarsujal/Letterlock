import { describe, expect, it } from "vitest";
import { createLetterPdfDefinition } from "../src/ui/lib/letterPdf";

describe("createLetterPdfDefinition", () => {
  it("keeps the subject once and preserves unicode in the letter body", () => {
    const definition = createLetterPdfDefinition(
      "Subject: Deposit return\n\nDear Priya,\nPlease return ₹1,200.\n\nSincerely,\nPriya",
    );
    const content = JSON.stringify(definition.content);

    expect(content.match(/Deposit return/g)).toHaveLength(1);
    expect(content).not.toContain("Subject:");
    expect(content).toContain("₹1,200");
    expect(content).toContain("Dear Priya");
  });
});
