import { describe, expect, it } from "vitest";
import { parseVoiceCommand } from "./intentParser";

const KNOWN = ["Ramesh", "Priya", "Suresh", "Lakshmi"];

describe("parseVoiceCommand", () => {
  it("parses Hinglish credit command: Ramesh ne 200 rupaye ka udhaar liya", () => {
    const res = parseVoiceCommand("Ramesh ne 200 rupaye ka udhaar liya.", KNOWN);
    expect(res.status).toBe("transaction");
    if (res.status === "transaction") {
      expect(res.intent).toBe("credit");
      expect(res.customerName).toBe("Ramesh");
      expect(res.amount).toBe(200);
    }
  });

  it("parses Hinglish credit command: Suresh ko 500 ka udhaar likh do", () => {
    const res = parseVoiceCommand("Suresh ko 500 ka udhaar likh do.", KNOWN);
    expect(res.status).toBe("transaction");
    if (res.status === "transaction") {
      expect(res.intent).toBe("credit");
      expect(res.customerName).toBe("Suresh");
      expect(res.amount).toBe(500);
    }
  });

  it("parses English credit command: Add 300 rupees credit to Priya", () => {
    const res = parseVoiceCommand("Add 300 rupees credit to Priya.", KNOWN);
    expect(res.status).toBe("transaction");
    if (res.status === "transaction") {
      expect(res.intent).toBe("credit");
      expect(res.customerName).toBe("Priya");
      expect(res.amount).toBe(300);
    }
  });

  it("parses Hinglish repayment command: Ramesh ne 100 rupaye wapas diye", () => {
    const res = parseVoiceCommand("Ramesh ne 100 rupaye wapas diye.", KNOWN);
    expect(res.status).toBe("transaction");
    if (res.status === "transaction") {
      expect(res.intent).toBe("repayment");
      expect(res.customerName).toBe("Ramesh");
      expect(res.amount).toBe(100);
    }
  });

  it("parses balance query: Kitna udhaar baaki hai Ramesh ka?", () => {
    const res = parseVoiceCommand("Kitna udhaar baaki hai Ramesh ka?", KNOWN);
    expect(res.status).toBe("balance_query");
    if (res.status === "balance_query") {
      expect(res.customerName).toBe("Ramesh");
    }
  });

  it("returns unsupported for unrelated phrases instead of pretending", () => {
    const res = parseVoiceCommand("What is the weather in Mumbai today?", KNOWN);
    expect(res.status).toBe("unsupported");
  });

  it("returns incomplete when amount is missing", () => {
    const res = parseVoiceCommand("Ramesh ko udhaar likh do", KNOWN);
    expect(res.status).toBe("incomplete");
  });
});
