import type { ComponentCreationType } from "#src/types/dom.types.ts";
import {
	IconArrowBarToRight,
	IconArrowBigUp,
	IconArrowBigUpLine,
	IconBackspace,
	IconCornerDownLeft,
} from "@tabler/icons-react";
import clsx from "clsx";
import type { ComponentPropsWithoutRef, FC, ReactNode } from "react";
import { createElement, memo, useState } from "react";

import classes from "./Keyboard.module.scss";

export type KeyboardProps = {
	readonly className?: string;
	readonly keys?: readonly (KeyboardKey | "spacer")[][];
	readonly components?: {
		readonly root?: ComponentCreationType<ComponentPropsWithoutRef<"div">>;
		readonly row?: ComponentCreationType<ComponentPropsWithoutRef<"div">>;
		readonly key?: ComponentCreationType<ComponentPropsWithoutRef<"button">>;
	};
	readonly value: string;
	readonly onChange: KeyboardChangeHandler;
	readonly caretIndex?: number;
	readonly onCaretIndexChange?: KeyboardCaretIndexChangeHandler;
};

export type KeyboardWidths = number | "auto" | `${number}fr`;

export type KeyboardState = { readonly shift: boolean; readonly capsLock: boolean };

export type KeyboardModifiedValue = {
	readonly value: string;
	readonly caretIndex?: number;
};

export type KeyboardLabelFn = (state: KeyboardState) => ReactNode;
export type KeyboardActiveFn = (state: KeyboardState) => boolean;
export type KeyboardOutputFn = (state: KeyboardState) => string;
export type KeyboardModifyValueFn = (
	value: string,
	caretIndex: number,
	state: KeyboardState
) => string | KeyboardModifiedValue;
export type KeyboardModifyStateFn = (state: KeyboardState) => Partial<KeyboardState>;
export type KeyboardChangeHandler = (value: string) => unknown;
export type KeyboardCaretIndexChangeHandler = (index: number) => unknown;

export type KeyboardKey = {
	readonly type?: "key";
	readonly widths?: KeyboardWidths;
	readonly active?: KeyboardActiveFn;
} & (
	| {
			readonly label: string;
			readonly shiftLabel?: string;
			readonly output?: never;
			readonly modifyValue?: never;
			readonly modifyState?: never;
	  }
	| {
			readonly label: string | KeyboardLabelFn;
			readonly shiftLabel?: string | KeyboardLabelFn;
			readonly output: string | KeyboardOutputFn;
			readonly modifyValue?: never;
			readonly modifyState?: never;
	  }
	| {
			readonly label: string | KeyboardLabelFn;
			readonly shiftLabel?: string | KeyboardLabelFn;
			readonly output?: never;
			readonly modifyValue: KeyboardModifyValueFn;
			readonly modifyState?: never;
	  }
	| {
			readonly label: string | KeyboardLabelFn;
			readonly shiftLabel?: string | KeyboardLabelFn;
			readonly output?: never;
			readonly modifyValue?: never;
			readonly modifyState: KeyboardModifyStateFn;
	  }
);

export type KeyboardSpacer = {
	readonly type: "spacer";
	readonly widths?: KeyboardWidths;
};

const getFlex = (widths: KeyboardWidths) =>
	widths === "auto" ? "1 1 auto" : `0 0 ${typeof widths === "number" ? `${widths}em` : widths}`;

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const DEFAULT_KEYS: readonly (KeyboardKey | "spacer" | KeyboardSpacer)[][] = [
	[
		{ label: "`", shiftLabel: "~" },
		{ label: "1", shiftLabel: "!" },
		{ label: "2", shiftLabel: "@" },
		{ label: "3", shiftLabel: "#" },
		{ label: "4", shiftLabel: "$" },
		{ label: "5", shiftLabel: "%" },
		{ label: "6", shiftLabel: "^" },
		{ label: "7", shiftLabel: "&" },
		{ label: "8", shiftLabel: "*" },
		{ label: "9", shiftLabel: "(" },
		{ label: "0", shiftLabel: ")" },
		{ label: "-", shiftLabel: "_" },
		{ label: "=", shiftLabel: "+" },
		{
			label: () => <IconBackspace stroke="0.1em" />,
			widths: "auto",
			modifyValue: (value, caretIndex) => {
				if (caretIndex === 0) return value;

				const grapheme = graphemeSegmenter.segment(value).containing(caretIndex - 1);
				if (!grapheme) return value.slice(0, caretIndex - 1) + value.slice(caretIndex);

				const newValue =
					value.slice(0, grapheme.index) + value.slice(grapheme.index + grapheme.segment.length);

				return caretIndex < grapheme.index + grapheme.segment.length
					? { value: newValue, caretIndex: grapheme.index }
					: newValue;
			},
		},
	],
	[
		{ label: () => <IconArrowBarToRight stroke="0.1em" />, widths: "auto", output: "\t" },
		{ label: "Q" },
		{ label: "W" },
		{ label: "E" },
		{ label: "R" },
		{ label: "T" },
		{ label: "Y" },
		{ label: "U" },
		{ label: "I" },
		{ label: "O" },
		{ label: "P" },
		{ label: "[", shiftLabel: "{" },
		{ label: "]", shiftLabel: "}" },
		{ label: "\\", shiftLabel: "|" },
	],
	[
		{
			label: () => <IconArrowBigUpLine stroke="0.1em" />,
			widths: 2,
			modifyState: (state) => ({ capsLock: !state.capsLock }),
			active: ({ capsLock }) => capsLock,
		},
		{ label: "A" },
		{ label: "S" },
		{ label: "D" },
		{ label: "F" },
		{ label: "G" },
		{ label: "H" },
		{ label: "J" },
		{ label: "K" },
		{ label: "L" },
		{ label: ";", shiftLabel: ":" },
		{ label: "'", shiftLabel: '"' },
		{ label: () => <IconCornerDownLeft stroke="0.1em" />, widths: "auto", output: "\n" },
	],
	[
		{
			label: () => <IconArrowBigUp stroke="0.1em" />,
			widths: "auto",
			modifyState: (state) => ({ shift: !state.shift }),
			active: ({ shift }) => shift,
		},
		{ label: "Z" },
		{ label: "X" },
		{ label: "C" },
		{ label: "V" },
		{ label: "B" },
		{ label: "N" },
		{ label: "M" },
		{ label: ",", shiftLabel: "<" },
		{ label: ".", shiftLabel: ">" },
		{ label: "/", shiftLabel: "?" },
		{
			label: () => <IconArrowBigUp stroke="0.1em" />,
			widths: "auto",
			modifyState: (state) => ({ shift: !state.shift }),
			active: ({ shift }) => shift,
		},
	],
	["spacer", { label: " ", widths: 8 }, "spacer"],
];

export const Keyboard: FC<KeyboardProps> = memo(
	({
		className,
		keys = DEFAULT_KEYS,
		components: {
			root: rootComponent = "div",
			row: rowComponent = "div",
			key: keyComponent = "button",
		} = {},
		value,
		onChange,
		caretIndex,
		onCaretIndexChange,
	}) => {
		const [state, _setState] = useState<KeyboardState>({ shift: false, capsLock: false });
		const setState = (state: Partial<KeyboardState>) =>
			_setState((current) => ({
				...current,
				...state,
				...(state.shift === false ? { capsLock: false } : {}),
			}));

		const handleChange = (value: string, caretIndex: number = value.length) => {
			onChange?.(value);
			onCaretIndexChange?.(Math.max(Math.min(caretIndex, value.length), 0));
			if (state.shift && !state.capsLock) setState({ shift: false });
		};

		const insertAtCaret = (insert: string) =>
			handleChange(
				insert.slice(0, caretIndex) + value + insert.slice(caretIndex),
				caretIndex === undefined ? undefined : caretIndex + insert.length
			);

		return createElement(
			rootComponent,
			{
				className: clsx(
					"Keyboard",
					className,
					classes.root,
					!!state.shift && classes["root--shift"]
				),
			},
			keys.map((row, r) =>
				createElement(
					rowComponent,
					{ className: classes.row, key: r },
					row.map((kKey, k) => {
						if (kKey === "spacer" || ("type" in kKey && kKey.type === "spacer")) {
							const widths = kKey === "spacer" ? "auto" : kKey.widths || "auto";

							return (
								<span
									key={k}
									className={classes.spacer}
									style={{
										"--Keyboard--spacer-flex": getFlex(widths),
									}}
								/>
							);
						}
						const {
							label,
							shiftLabel,
							widths = 1,
							active,
							output,
							modifyValue,
							modifyState,
						} = kKey;

						const resolvedLabel = typeof label === "string" ? label : label(state);
						const resolvedShiftLabel =
							typeof shiftLabel === "string" ? shiftLabel : shiftLabel?.(state);

						return createElement(
							keyComponent,
							{
								key: k,
								className: classes.key,
								style: {
									"--Keyboard--key-flex": getFlex(widths),
								},
								type: "button",
								onClick: () => {
									if (output !== undefined)
										insertAtCaret(typeof output === "string" ? output : output(state));
									else if (modifyValue) {
										const workingIndex = caretIndex === undefined ? value.length : caretIndex;
										const resolvedValue = modifyValue(value, workingIndex, state);

										const resolvedValueObj: KeyboardModifiedValue =
											typeof resolvedValue === "string" ? { value: resolvedValue } : resolvedValue;

										handleChange(
											resolvedValueObj.value,
											resolvedValueObj.caretIndex ??
												workingIndex + (resolvedValueObj.value.length - value.length)
										);
									} else if (modifyState) setState(modifyState(state));
									else if (state.shift)
										insertAtCaret(
											shiftLabel !== undefined ? shiftLabel.toUpperCase() : label.toUpperCase()
										);
									else insertAtCaret(label.toLowerCase());
								},
							},
							<span className={classes.key__content}>
								{resolvedShiftLabel !== undefined && (
									<span className={clsx(classes.key__label, classes["key__label--shift"])}>
										{resolvedShiftLabel}
									</span>
								)}
								<span className={classes.key__label}>{resolvedLabel}</span>
								{active && (
									<span
										className={clsx(
											classes.key__active,
											active?.(state) && classes["key__active--on"]
										)}
									/>
								)}
							</span>
						);
					})
				)
			)
		);
	}
);
