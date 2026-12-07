// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { act, type ReactNode, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GamepadButtonLabel } from "@sandy-likes-code/event-dispatcher.gamepad";

const controls = vi.hoisted(() => ({
	buttons: new Map<string, EventDispatcher<GamepadButton>>(),
}));

vi.mock("@sandy-likes-code/event-dispatcher.gamepad", async () => {
	const { eventDispatcher } = await import("@sandy-likes-code/event-dispatcher");
	const emptyButton: GamepadButton = { pressed: false, touched: false, value: 0 };
	for (const label of ["FACE_BOTTOM", "FACE_RIGHT"])
		controls.buttons.set(label, eventDispatcher(emptyButton));
	return {
		allGamepadDirection: eventDispatcher({ x: 0, y: 0 }).getReadonly(),
		getDispatcherForButton: (label: string) => {
			const dispatcher = controls.buttons.get(label);
			if (!dispatcher) throw new Error(`Unexpected button: ${label}`);
			return dispatcher;
		},
	};
});

vi.mock("react-transition-group", () => ({
	TransitionGroup: ({ children }: { children: ReactNode }) => <>{children}</>,
	CSSTransition: ({
		children,
		in: present,
	}: {
		children: (status: "entered" | "exited") => ReactNode;
		in?: boolean;
	}) => children(present ? "entered" : "exited"),
}));

vi.mock("#utils/view.utils.ts", () => ({ renderView: () => <TestView /> }));
vi.mock("#src/components/ArtificialCaretInput/ArtificialCaretInput.tsx", () => ({
	ArtificialCaretInput: () => <input aria-label="Text entry" autoFocus />,
}));
vi.mock("#src/components/Keyboard/Keyboard.tsx", () => ({
	Keyboard: () => <button>Keyboard key</button>,
}));

import { App } from "./App";
import { useAppContext } from "#contexts/AppContext.ctx.tsx";
import { useMarkViewAsReady } from "#components/View/View.ctx.tsx";
import { useTextEntry } from "#components/ui/TextEntry/TextEntry.tsx";
import type { EventDispatcher } from "@sandy-likes-code/event-dispatcher";

const activated = vi.fn();

const TestView = () => {
	const ready = useMarkViewAsReady();
	const { setView } = useAppContext();
	const openTextEntry = useTextEntry();
	useEffect(() => ready(), [ready]);
	return (
		<>
			<button onClick={activated}>Activate</button>
			<button onClick={() => setView("SETTINGS")}>Settings</button>
			<button onClick={() => openTextEntry()}>Open text entry</button>
			<button disabled>Disabled</button>
		</>
	);
};

let root: Root;
let container: HTMLDivElement;

const button = (text: string) => {
	const found = [...document.querySelectorAll("button")].find((item) => item.textContent === text);
	if (!found) throw new Error(`Missing button: ${text}`);
	return found;
};

const setButton = (label: GamepadButtonLabel, pressed: boolean) => {
	const dispatcher = controls.buttons.get(label);
	if (!dispatcher) throw new Error(`Missing dispatcher: ${label}`);
	act(() => dispatcher.fire({ pressed, touched: pressed, value: pressed ? 1 : 0 }));
};

beforeEach(async () => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	}));
	activated.mockClear();
	for (const dispatcher of controls.buttons.values())
		dispatcher.fire({ pressed: false, touched: false, value: 0 });
	container = document.createElement("div");
	document.body.append(container);
	root = createRoot(container);
	await act(async () => {
		root.render(
			<MantineProvider env="test">
				<App />
			</MantineProvider>
		);
	});
});

afterEach(() => {
	act(() => root.unmount());
	container.remove();
	vi.unstubAllGlobals();
});

it("activates a focused button for pressed events, without activating inert content", () => {
	button("Activate").focus();
	setButton("FACE_BOTTOM", true);
	setButton("FACE_BOTTOM", true);
	expect(activated).toHaveBeenCalledTimes(2);
	setButton("FACE_BOTTOM", false);
	setButton("FACE_BOTTOM", true);
	expect(activated).toHaveBeenCalledTimes(3);

	setButton("FACE_BOTTOM", false);
	button("Activate").closest(".View")?.setAttribute("inert", "");
	setButton("FACE_BOTTOM", true);
	expect(activated).toHaveBeenCalledTimes(3);
});

it("cancels text entry before navigating back", async () => {
	await act(async () => button("Settings").click());
	expect(document.querySelector('[aria-label="Back"]')).not.toBeNull();

	button("Open text entry").focus();
	expect(document.activeElement).toBe(button("Open text entry"));
	expect(button("Open text entry").closest("[inert]")).toBeNull();
	const click = vi.spyOn(button("Open text entry"), "click");
	await act(async () => setButton("FACE_BOTTOM", true));
	expect(click).toHaveBeenCalledOnce();
	setButton("FACE_BOTTOM", false);
	expect(document.querySelector('[role="dialog"]')).not.toBeNull();

	setButton("FACE_RIGHT", true);
	expect(document.querySelector('[role="dialog"]')).toBeNull();
	expect(document.querySelector('[aria-label="Back"]')).not.toBeNull();
	setButton("FACE_RIGHT", true);
	expect(document.querySelector('[aria-label="Back"]')).toBeNull();
});

it("activates the focused control in text entry", async () => {
	await act(async () => button("Open text entry").click());
	const key = button("Keyboard key");
	const onClick = vi.fn();
	key.addEventListener("click", onClick);
	key.focus();
	setButton("FACE_BOTTOM", true);
	expect(onClick).toHaveBeenCalledOnce();
});
