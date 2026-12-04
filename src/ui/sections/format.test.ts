import { describe, expect, it } from "vitest";
import { formatDate, formatPeriod } from "./format";

describe("formatPeriod", () => {
  it("formats years and months, with Present for ongoing roles", () => {
    expect(formatDate("2024")).toBe("2024");
    expect(formatDate("2024-03")).toBe("Mar 2024");
    expect(formatDate("2019-12")).toBe("Dec 2019");
    expect(formatPeriod("2021-01", "2023")).toBe("Jan 2021 – 2023");
    expect(formatPeriod("2023-09")).toBe("Sep 2023 – Present");
  });
});
