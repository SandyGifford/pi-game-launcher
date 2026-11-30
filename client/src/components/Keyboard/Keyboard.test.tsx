import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Keyboard } from "./Keyboard";

it.each([
	{ value: "abc", caretIndex: 0, expectedValue: "abc", expectedCaret: 0 },
	{ value: "abc", caretIndex: 2, expectedValue: "ac", expectedCaret: 1 },
	{ value: "a😀b", caretIndex: 3, expectedValue: "ab", expectedCaret: 1 },
	{ value: "ae\u0301b", caretIndex: 3, expectedValue: "ab", expectedCaret: 1 },
	{ value: "a👩‍💻b", caretIndex: 6, expectedValue: "ab", expectedCaret: 1 },
	{ value: "a😀b", caretIndex: 2, expectedValue: "ab", expectedCaret: 1 },
	{ value: "a😀", caretIndex: undefined, expectedValue: "a", expectedCaret: 1 },
])(
	"deletes the grapheme before caret $caretIndex in $value",
	({ value, caretIndex, expectedValue, expectedCaret }) => {
		const buttons: ComponentPropsWithoutRef<"button">[] = [];
		const Key = (props: ComponentPropsWithoutRef<"button">) => {
			buttons.push(props);
			return <button {...props} />;
		};
		const onChange = vi.fn();
		const onCaretIndexChange = vi.fn();

		renderToStaticMarkup(
			<Keyboard
				components={{ key: Key }}
				value={value}
				caretIndex={caretIndex}
				onChange={onChange}
				onCaretIndexChange={onCaretIndexChange}
			/>
		);

		const backspace = buttons.find((button) =>
			renderToStaticMarkup(<>{button.children}</>).includes("tabler-icon-backspace")
		);
		expect(backspace?.onClick).toBeDefined();
		backspace?.onClick?.({} as MouseEvent<HTMLButtonElement>);

		expect(onChange).toHaveBeenCalledWith(expectedValue);
		expect(onCaretIndexChange).toHaveBeenCalledWith(expectedCaret);
	}
);

it("advances the caret when a custom value modifier inserts text", () => {
	let click: ComponentPropsWithoutRef<"button">["onClick"];
	const Key = (props: ComponentPropsWithoutRef<"button">) => {
		click = props.onClick;
		return <button {...props} />;
	};
	const onChange = vi.fn();
	const onCaretIndexChange = vi.fn();

	renderToStaticMarkup(
		<Keyboard
			components={{ key: Key }}
			keys={[[{ label: "Insert", modifyValue: () => "axb" }]]}
			value="ab"
			caretIndex={1}
			onChange={onChange}
			onCaretIndexChange={onCaretIndexChange}
		/>
	);

	expect(click).toBeDefined();
	click?.({} as MouseEvent<HTMLButtonElement>);
	expect(onChange).toHaveBeenCalledWith("axb");
	expect(onCaretIndexChange).toHaveBeenCalledWith(2);
});
