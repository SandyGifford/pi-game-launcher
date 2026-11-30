import {
	IconArrowBarToRight,
	IconArrowBigUp,
	IconArrowBigUpLine,
	IconBackspace,
	IconCornerDownLeft,
} from "@tabler/icons-react";
import type { KeyboardKey, KeyboardSpacer } from "./keybaord.types";

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export const KEYBOARD_DEFAULT_KEYS: readonly (KeyboardKey | "spacer" | KeyboardSpacer)[][] = [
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