import { describe, expect, it, vi } from "vitest";
import * as z from "zod";
import { ActionError, invokeAction, type Action } from "../src/index.ts";

interface Ctx {
  ok: boolean;
}

function action<Args>(overrides: Partial<Action<Ctx, Args>>): Action<Ctx, Args> {
  return {
    id: "layer.addSolid",
    title: "Add a colour layer",
    description: "Adds a flat colour clip.",
    keywords: ["solid"],
    category: "Timeline",
    when: (c) => c.ok,
    run: () => undefined,
    ...overrides,
  };
}

describe("invokeAction (an action held directly, e.g. by a button)", () => {
  it("validates args like the registry, filling an all-optional object with {}", async () => {
    const run = vi.fn((_c: Ctx, args: { seconds?: number }) => {
      expect(args).toEqual({});
      return undefined;
    });
    await invokeAction(
      action<{ seconds?: number }>({
        argsSchema: z.object({ seconds: z.number().optional() }),
        run,
      }),
      { ok: true },
      undefined,
    );
    expect(run).toHaveBeenCalledOnce();
  });

  it("rejects bad args and unavailable actions instead of running them", () => {
    const run = vi.fn(() => undefined);
    const withArgs = action<{ to: number }>({ argsSchema: z.object({ to: z.number() }), run });
    expect(() => invokeAction(withArgs, { ok: true }, { to: "x" })).toThrow();
    expect(() => invokeAction(withArgs, { ok: false }, { to: 1 })).toThrow(ActionError);
    expect(run).not.toHaveBeenCalled();
  });

  it("runs an action without a schema with undefined args", async () => {
    const run = vi.fn(() => undefined);
    await invokeAction(action({ run }), { ok: true });
    expect(run).toHaveBeenCalledWith({ ok: true }, undefined);
  });
});
