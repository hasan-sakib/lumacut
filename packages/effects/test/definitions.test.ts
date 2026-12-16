import { describe, expect, it } from "vitest";
import { EFFECTS, TRANSITIONS, defaultParams, type ParamDef } from "../src/index.ts";

/** Each default value is valid for its own parameter definition. */
function validDefault(d: ParamDef): boolean {
  switch (d.type) {
    case "number":
    case "int":
      return (
        d.default >= d.min &&
        d.default <= d.max &&
        (d.type === "number" || Number.isInteger(d.default))
      );
    case "boolean":
      return typeof d.default === "boolean";
    case "enum":
      return d.options.some((o) => o.value === d.default);
    case "color":
      return [d.default.r, d.default.g, d.default.b, d.default.a].every((v) => v >= 0 && v <= 1);
    case "vec2":
      return d.default.every((v) => v >= d.min && v <= d.max);
  }
}

describe("effect and transition definitions", () => {
  it("40 effects and 14 transitions with unique ids", () => {
    expect(EFFECTS).toHaveLength(40);
    expect(TRANSITIONS).toHaveLength(14);
    const ids = [...EFFECTS, ...TRANSITIONS].map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([...EFFECTS, ...TRANSITIONS].map((d) => [d.id, d] as const))(
    "%s has named, unique params with valid defaults",
    (_id, def) => {
      expect(def.name.trim()).not.toBe("");
      expect(def.description.trim()).not.toBe("");
      const paramIds = def.params.map((p) => p.id);
      expect(new Set(paramIds).size).toBe(paramIds.length);
      for (const p of def.params) expect(validDefault(p), `${def.id}.${p.id}`).toBe(true);
      expect(Object.keys(defaultParams(def.params)).sort()).toEqual([...paramIds].sort());
    },
  );

  it("only keying and shape effects stay on the clip", () => {
    expect(
      EFFECTS.filter((e) => e.appliesTo === "clip")
        .map((e) => e.id)
        .sort(),
    ).toEqual(["chromaKey", "dropShadow", "fill", "innerGlow", "lumaKey", "outerGlow", "stroke"]);
  });

  it("every effect has at least one shader pass", () => {
    for (const e of EFFECTS) expect(e.passes.length, e.id).toBeGreaterThan(0);
  });
});
