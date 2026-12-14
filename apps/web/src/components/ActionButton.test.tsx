import { ActionError, ActionRegistry } from "@lumacut/actions";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Tooltip } from "radix-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as z from "zod";
import { ActionButton } from "./ActionButton.tsx";

afterEach(cleanup);

describe("ActionButton", () => {
  it("labels icon buttons, reflects availability and runs the action", () => {
    const run = vi.fn(() => undefined);
    const registry = new ActionRegistry<{ ok: boolean }>();
    const action = registry.register({
      id: "asset.delete",
      title: "Delete asset",
      description: "Delete it.",
      keywords: ["remove"],
      category: "Library",
      icon: "trash",
      shortcut: "Delete",
      when: (c) => c.ok,
      run,
    });
    const { rerender } = render(
      <Tooltip.Provider>
        <ActionButton action={action} ctx={{ ok: true }} variant="icon" />
      </Tooltip.Provider>,
    );
    const button = screen.getByRole("button", { name: "Delete asset" });
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Delete");
    expect(button.textContent).toBe("");
    fireEvent.click(button);
    expect(run).toHaveBeenCalledOnce();
    rerender(
      <Tooltip.Provider>
        <ActionButton action={action} ctx={{ ok: false }} variant="label" />
      </Tooltip.Provider>,
    );
    expect(screen.getByRole("button", { name: "Delete asset" }).hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByText("Delete asset")).toBeTruthy();
  });

  it("validates args before running, so an all-optional action works with no args", () => {
    const run = vi.fn((_c: { ok: boolean }, args: { seconds?: number }) => {
      expect(args).toEqual({});
      return undefined;
    });
    const action = new ActionRegistry<{ ok: boolean }>().register<{ seconds?: number }>({
      id: "layer.addSolid",
      title: "Add a colour layer",
      description: "Adds a flat colour clip.",
      keywords: ["solid"],
      category: "Timeline",
      when: () => true,
      argsSchema: z.object({ seconds: z.number().optional() }),
      run,
    });
    render(
      <Tooltip.Provider>
        <ActionButton action={action} ctx={{ ok: true }} />
      </Tooltip.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add a colour layer" }));
    expect(run).toHaveBeenCalledOnce();
  });

  it("reports a failing action instead of failing silently", () => {
    const onError = vi.fn();
    const action = new ActionRegistry<{ ok: boolean }>().register({
      id: "asset.retry",
      title: "Retry",
      description: "Retries processing.",
      keywords: ["again"],
      category: "Library",
      when: () => true,
      run: () => {
        throw new ActionError("Nothing to retry.");
      },
    });
    render(
      <Tooltip.Provider>
        <ActionButton action={action} ctx={{ ok: true }} onError={onError} />
      </Tooltip.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onError).toHaveBeenCalledWith("Nothing to retry.");
  });
});
