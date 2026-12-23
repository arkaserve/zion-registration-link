import { describe, it, expect } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes every cell", () => {
    expect(toCsv([["a,b", 'say "hi"'], [1, ""]])).toBe('"a,b","say ""hi"""\r\n"1",""');
  });

  it("stops typed text from running as a formula but leaves phone numbers alone", () => {
    expect(toCsv([["=1+1"]])).toBe(`"'=1+1"`);
    expect(toCsv([["@cmd"]])).toBe(`"'@cmd"`);
    expect(toCsv([["+1 555 000 0000"]])).toBe('"+1 555 000 0000"');
  });
});
