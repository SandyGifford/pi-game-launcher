// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useElementHandler } from "./useElementHandler";

it("cleans up a capturing listener when the element changes or unmounts", () => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	const first = document.createElement("button");
	const second = document.createElement("button");
	const root = createRoot(document.createElement("div"));
	const listener = vi.fn();
	const Fixture = ({ element }: { element: HTMLElement }) => {
		useElementHandler(listener, [listener], element, "click", { addOptions: true });
		return null;
	};

	act(() => root.render(<Fixture element={first} />));
	first.click();
	act(() => root.render(<Fixture element={second} />));
	first.click();
	second.click();
	act(() => root.unmount());
	second.click();

	expect(listener).toHaveBeenCalledTimes(2);
	vi.unstubAllGlobals();
});
