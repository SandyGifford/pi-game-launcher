// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Keyboard } from "../Keyboard/Keyboard";
import { TextEntry } from "../ui/TextEntry/TextEntry";
import { ArtificialCaretInput } from "./ArtificialCaretInput";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	vi.stubGlobal("CSS", { supports: () => true });
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener() {},
		removeEventListener() {},
	}));
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			disconnect() {}
		}
	);
	vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
		setTimeout(callback, 0)
	);
	vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
	Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 16);
	container = document.createElement("div");
	document.body.append(container);
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	container.remove();
	vi.unstubAllGlobals();
});

function Fixture({ type = "text" }: { type?: "text" | "password" }) {
	const [value, setValue] = useState("abcd");
	const [index, setIndex] = useState(4);
	return (
		<MantineProvider env="test">
			<ArtificialCaretInput
				type={type}
				value={value}
				onChange={setValue}
				caretIndex={index}
				onCaretIndexChange={setIndex}
			/>
			<Keyboard
				keys={[[{ label: "X" }]]}
				value={value}
				onChange={setValue}
				caretIndex={index}
				onCaretIndexChange={setIndex}
			/>
			<button id="move" onClick={() => setIndex(1)}>
				Move
			</button>
			<output>{index}</output>
		</MantineProvider>
	);
}

const field = () => {
	const element = container.querySelector<HTMLInputElement>("input");
	if (!element) throw new Error("Missing editable field");
	return element;
};

const selectOffset = (element: HTMLInputElement, offset: number, notify = true) => {
	element.setSelectionRange(offset, offset);
	if (notify) document.dispatchEvent(new Event("selectionchange"));
};

it("retains a native insertion point when a keyboard key gains focus", () => {
	Range.prototype.getBoundingClientRect = function () {
		return new DOMRect(this.startOffset * 10, 0, 0, 16);
	};
	act(() => root.render(<Fixture />));
	const input = field();
	act(() => {
		input.focus();
		selectOffset(input, 2, false);
	});
	const key = container.querySelector<HTMLButtonElement>(".Keyboard button");
	if (!key) throw new Error("Missing keyboard key");
	act(() => key.focus());
	act(() => key.click());
	expect(input.value).toBe("abxcd");
	expect(container.querySelector("output")?.textContent).toBe("3");
	const caret = input.parentElement?.querySelector<HTMLElement>('[aria-hidden="true"]');
	expect(caret?.style.getPropertyValue("--ArtificialCaret--x")).toBe("30px");
	act(() => {
		input.setSelectionRange(0, 0);
		input.focus();
	});
	expect(input.selectionStart).toBe(3);
});

it("allows pointer focus to choose a new insertion point", () => {
	act(() => root.render(<Fixture />));
	const input = field();
	const setSelectionRange = vi.spyOn(input, "setSelectionRange");
	act(() => {
		input.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
		input.focus();
	});
	expect(setSelectionRange).not.toHaveBeenCalled();
	act(() => {
		selectOffset(input, 1);
		input.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
	});
	expect(input.selectionStart).toBe(1);
	expect(container.querySelector("output")?.textContent).toBe("1");
});

it("applies an external position change to the focused native selection", () => {
	act(() => root.render(<Fixture />));
	const input = field();
	act(() => input.focus());
	const move = container.querySelector<HTMLButtonElement>("#move");
	if (!move) throw new Error("Missing move button");
	act(() => move.click());
	expect(document.activeElement).toBe(input);
	expect(input.selectionStart).toBe(1);
	expect(container.querySelector("output")?.textContent).toBe("1");
});

it("tracks selection changes only while the field is focused", () => {
	act(() => root.render(<Fixture />));
	const input = field();
	act(() => {
		input.focus();
		selectOffset(input, 2);
	});
	expect(container.querySelector("output")?.textContent).toBe("2");
	const key = container.querySelector<HTMLButtonElement>(".Keyboard button");
	if (!key) throw new Error("Missing keyboard key");
	act(() => {
		key.focus();
		selectOffset(input, 1);
	});
	expect(container.querySelector("output")?.textContent).toBe("2");
});

it("repositions the caret on scroll using the latest selection", () => {
	Range.prototype.getBoundingClientRect = function () {
		const input = container.querySelector<HTMLInputElement>("input");
		return new DOMRect(this.startOffset * 10 - (input?.scrollLeft ?? 0), 0, 0, 16);
	};
	act(() => root.render(<Fixture />));
	const input = field();
	act(() => {
		input.focus();
		selectOffset(input, 2);
	});
	act(() => {
		input.scrollLeft = 5;
		input.dispatchEvent(new Event("scroll"));
	});
	const caret = input.parentElement?.querySelector<HTMLElement>('[aria-hidden="true"]');
	expect(caret?.style.getPropertyValue("--ArtificialCaret--x")).toBe("15px");
});

it("renders an inert mirror without duplicating input focus or scroll handlers", () => {
	const onScroll = vi.fn();
	act(() =>
		root.render(
			<MantineProvider env="test">
				<ArtificialCaretInput
					id="entry"
					label="Entry"
					data-autofocus
					value="abcd"
					onChange={() => {}}
					caretIndex={2}
					onCaretIndexChange={() => {}}
					onScroll={onScroll}
					rightSection={<button>Action</button>}
				/>
			</MantineProvider>
		)
	);
	const mirror = container.querySelector<HTMLElement>("[inert]");
	const mirrorInput = mirror?.querySelector<HTMLElement>(".mantine-Input-input");
	if (!mirror || !mirrorInput) throw new Error("Missing mirror input");
	expect(mirror.getAttribute("aria-hidden")).toBe("true");
	expect(mirrorInput.tagName).toBe("DIV");
	expect(mirrorInput.textContent).toBe("abcd");
	expect(mirrorInput.id).not.toBe(field().id);
	expect(mirrorInput.hasAttribute("data-autofocus")).toBe(false);
	expect(mirror.querySelector("button")?.textContent).toBe("Action");
	act(() => mirrorInput.dispatchEvent(new Event("scroll")));
	expect(onScroll).not.toHaveBeenCalled();
	act(() => field().dispatchEvent(new Event("scroll")));
	expect(onScroll).toHaveBeenCalledOnce();
});

it("uses an externally moved position while the keyboard has focus", () => {
	act(() => root.render(<Fixture />));
	const key = container.querySelector<HTMLButtonElement>(".Keyboard button");
	const move = container.querySelector<HTMLButtonElement>("#move");
	if (!key || !move) throw new Error("Missing controls");
	act(() => {
		key.focus();
		move.click();
	});
	act(() => key.click());
	expect(field().value).toBe("axbcd");
	expect(container.querySelector("output")?.textContent).toBe("2");
});

it("tracks physical input and its native insertion point", () => {
	act(() => root.render(<Fixture />));
	const input = field();
	act(() => {
		input.focus();
		selectOffset(input, 2);
		const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
		if (!setValue) throw new Error("Missing input value setter");
		setValue.call(input, "abxcd");
		input.setSelectionRange(3, 3);
		input.dispatchEvent(new Event("input", { bubbles: true }));
	});
	expect(input.value).toBe("abxcd");
	expect(container.querySelector("output")?.textContent).toBe("3");
	expect(input.selectionStart).toBe(3);
});

it("inserts successive keyboard characters at the text-entry caret", () => {
	act(() =>
		root.render(
			<MantineProvider env="test">
				<TextEntry defaultValue="abcd" />
			</MantineProvider>
		)
	);
	const input = field();
	act(() => {
		input.focus();
		selectOffset(input, 2);
	});
	const buttons = [...container.querySelectorAll<HTMLButtonElement>(".Keyboard button")];
	const a = buttons.find((button) => button.textContent === "A");
	const b = buttons.find((button) => button.textContent === "B");
	if (!a || !b) throw new Error("Missing keyboard buttons");
	act(() => {
		a.focus();
		a.click();
	});
	act(() => b.click());
	expect(input.value).toBe("ababcd");
});

it("keeps the native password field and keyboard available without a mask support check", () => {
	vi.stubGlobal("CSS", { supports: () => false });
	act(() =>
		root.render(
			<MantineProvider env="test">
				<TextEntry type="password" />
			</MantineProvider>
		)
	);
	expect(field().type).toBe("password");
	expect(field().disabled).toBe(false);
	expect(container.querySelector<HTMLButtonElement>('[aria-label="Submit"]')?.disabled).toBe(false);
	expect(container.querySelector(".Keyboard")?.parentElement?.hasAttribute("inert")).toBe(false);
});
