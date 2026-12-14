import { BUILTIN_LUTS, LOOK_GROUPS } from "@lumacut/engine/color";
import { describe, expect, it } from "vitest";
import { allItems, lutItems, lutName, searchItems, withLutItems, YOUR_LUTS } from "./items.ts";

describe("look cards", () => {
  it("lists the 20 built-in looks grouped in picker order", () => {
    const looks = allItems().filter((i) => i.kind === "look");
    expect(looks).toHaveLength(BUILTIN_LUTS.length);
    expect(BUILTIN_LUTS).toHaveLength(20);
    const order = looks.map((l) => LOOK_GROUPS.indexOf(l.category as (typeof LOOK_GROUPS)[number]));
    expect(order.every((g) => g >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const group of LOOK_GROUPS) {
      expect(looks.filter((l) => l.category === group)).toHaveLength(5);
    }
  });

  it("turns your .cube files into look cards that apply by asset id", () => {
    const [card] = lutItems([{ id: "lut1", name: "Teal grade.CUBE" }]);
    expect(card).toMatchObject({
      key: "look:lut1",
      kind: "look",
      name: "Teal grade",
      category: YOUR_LUTS,
      action: { id: "color.applyLut", args: { look: "lut1" } },
    });
    expect(lutName("a.cube.cube")).toBe("a.cube");
    expect(searchItems(lutItems([{ id: "lut1", name: "Teal grade.cube" }]), "teal")).toHaveLength(
      1,
    );
  });

  it("puts your LUTs just before the built-in looks", () => {
    const items = allItems();
    const mine = lutItems([{ id: "lut1", name: "Mine.cube" }]);
    const merged = withLutItems(items, mine);
    const firstLook = items.findIndex((i) => i.kind === "look");
    expect(merged[firstLook]?.key).toBe("look:lut1");
    expect(merged).toHaveLength(items.length + 1);
    expect(withLutItems(items, [])).toEqual(items);
    const noLooks = items.filter((i) => i.kind !== "look");
    expect(withLutItems(noLooks, mine).at(-1)?.key).toBe("look:lut1");
  });
});
