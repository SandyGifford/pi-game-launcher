import type { ReactNode } from "react";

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
