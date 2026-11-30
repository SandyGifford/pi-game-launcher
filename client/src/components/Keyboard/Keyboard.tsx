import type { ComponentCreationType } from "#src/types/dom.types.ts";
import clsx from "clsx";
import type { ComponentPropsWithoutRef, FC } from "react";
import { createElement, memo, useState } from "react";
import type {
	KeyboardCaretIndexChangeHandler,
	KeyboardChangeHandler,
	KeyboardKey,
	KeyboardModifiedValue,
	KeyboardState,
	KeyboardWidths,
} from "./keybaord.types";
import { KEYBOARD_DEFAULT_KEYS } from "./keyboard.consts";

import classes from "./Keyboard.module.scss";

export type KeyboardProps = {
	readonly className?: string;
	readonly keys?: readonly (KeyboardKey | "spacer")[][];
	readonly components?: {
		readonly key?: ComponentCreationType<ComponentPropsWithoutRef<"button">>;
	};
	readonly value: string;
	readonly onChange: KeyboardChangeHandler;
	readonly caretIndex?: number;
	readonly onCaretIndexChange?: KeyboardCaretIndexChangeHandler;
};

const getFlex = (widths: KeyboardWidths) =>
	widths === "auto"
		? "1 1 auto"
		: `0 0 ${typeof widths === "number" ? `calc(${widths} * var(--Keyboard--key-size))` : widths}`;

export const Keyboard: FC<KeyboardProps> = memo(
	({
		className,
		keys = KEYBOARD_DEFAULT_KEYS,
		components: { key: keyComponent = "button" } = {},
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
				value.slice(0, caretIndex ?? value.length) +
					insert +
					value.slice(caretIndex ?? value.length),
				caretIndex === undefined ? undefined : caretIndex + insert.length
			);

		return (
			<div
				className={clsx(
					"Keyboard",
					className,
					classes.root,
					!!state.shift && classes["root--shift"]
				)}
			>
				<div className={classes.keyboard}>
					{keys.map((row, r) => (
						<div key={r} className={classes.row}>
							{row.map((kKey, k) => {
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
													typeof resolvedValue === "string"
														? { value: resolvedValue }
														: resolvedValue;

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
							})}
						</div>
					))}
				</div>
			</div>
		);
	}
);
