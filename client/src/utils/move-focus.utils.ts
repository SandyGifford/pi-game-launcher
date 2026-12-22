import type { Vec2 } from "#types/vec2.types.ts";
import type React from "react";

const AXIS_DEADZONE = 5;

export const CLICKABLE_FOCUS_SELECTORS: readonly string[] = ["button", "input[type='checkbox']"];
export const INPUT_FOCUS_SELECTORS: readonly string[] = ["input:not([type='checkbox'])", "textArea", "[contenteditable]"];
const FOCUSABLE_SELECTORS: readonly string[] = [
	...CLICKABLE_FOCUS_SELECTORS,
	...INPUT_FOCUS_SELECTORS,
];

type HTMLElementType = HTMLElement | HTMLElementTagNameMap[keyof HTMLElementTagNameMap];
type HTMLElementWithSelectionType = Extract<
	HTMLElementType,
	{ readonly selectionStart: number | null }
>;

const isFocusable = (element: unknown): element is HTMLElementType =>
	element instanceof HTMLElement && FOCUSABLE_SELECTORS.some((sel) => element.matches(sel));
const isSelectable = (element: unknown): element is HTMLElementWithSelectionType =>
	element instanceof HTMLElement &&
	"selectionStart" in element &&
	(element.selectionStart === null || typeof element.selectionStart === "number");

type DOMEdge = Extract<keyof DOMRect, "top" | "left" | "right" | "bottom">;

const _moveFocus = (
	{ x, y }: Vec2,
	cached: Map<HTMLElementType, DOMRect>,
	container: HTMLElementType | undefined,
	e?: KeyboardEvent | React.KeyboardEvent
) => {
	if (!container) return;

	const getRect = (el: HTMLElementType): DOMRect => {
		if (cached.has(el)) return cached.get(el)!;
		const rect = el.getBoundingClientRect();
		cached.set(el, rect);
		return rect;
	};

	const viewRect = getRect(container);
	const active: HTMLElementType | undefined =
		isFocusable(document.activeElement) && container.contains(document.activeElement)
			? document.activeElement
			: undefined;
	const els = [
		...container.querySelectorAll(
			FOCUSABLE_SELECTORS.map(
				(sel) => `${sel}:not(:disabled,[data-disabled],[inert],[inert] *)`
			).join(",")
		),
	];

	const fromRect = active && getRect(active);
	const focusBestEl = (
		direction: number,
		axisStartProp: DOMEdge,
		axisEndProp: DOMEdge,
		crossStartProp: DOMEdge,
		crossEndProp: DOMEdge
	) => {
		let bestEl: HTMLElementType | undefined;

		const dir = direction / Math.abs(direction);
		const initCrossStart = fromRect?.[crossStartProp] ?? viewRect[crossStartProp];
		const initCrossEnd = fromRect?.[crossEndProp] ?? viewRect[crossEndProp];
		const initCrossCenter = (initCrossStart + initCrossEnd) / 2;
		const initAxisPosition = fromRect
			? (fromRect[axisStartProp] + fromRect[axisEndProp]) / 2
			: viewRect[direction > 0 ? axisStartProp : axisEndProp];
		let bestAxisDist = 0;
		let bestCrossDist = 0;
		let bestCrossOverlaps = false;

		els.forEach((el) => {
			if (!isFocusable(el) || el === active) return;

			const rect = getRect(el);

			const crossStart = rect[crossStartProp];
			const crossEnd = rect[crossEndProp];
			const crossCenter = (crossStart + crossEnd) / 2;
			const crossOverlaps = !(crossEnd <= initCrossStart) && !(crossStart >= initCrossEnd);
			const axisPosition = (rect[axisStartProp] + rect[axisEndProp]) / 2;
			const axisDist = Math.abs(axisPosition - initAxisPosition);
			const crossDist = Math.abs(crossCenter - initCrossCenter);

			if (axisPosition * dir <= initAxisPosition * dir) return;
			if (fromRect && !crossOverlaps && axisDist <= AXIS_DEADZONE) return;

			if (
				!bestEl ||
				(crossOverlaps && !bestCrossOverlaps) ||
				(crossOverlaps === bestCrossOverlaps &&
					(axisDist < bestAxisDist || (axisDist === bestAxisDist && crossDist < bestCrossDist)))
			) {
				bestEl = el;
				bestAxisDist = axisDist;
				bestCrossDist = crossDist;
				bestCrossOverlaps = crossOverlaps;
			}
		});

		bestEl?.focus();

		return bestEl;
	};

	if (x) {
		const shouldMoveToNextElement = (text: string, start: number | null, end: number | null) => {
			if (start === null || end === null) return true;
			const isCollapsed = start === end;
			const isAtStart = isCollapsed && start === 0;
			const isAtEnd = isCollapsed && start === text.length;

			return (isAtStart && x <= 0) || (isAtEnd && x >= 0);
		};

		if (isSelectable(active)) {
			if (!shouldMoveToNextElement(active.value, active.selectionStart, active.selectionEnd))
				return;
		} else if (active?.contentEditable) {
			const sel = window.getSelection();
			if (sel && active.contains(sel.focusNode) && sel.focusNode === sel.anchorNode) {
				if (!shouldMoveToNextElement(active.textContent, sel.anchorOffset, sel.focusOffset)) return;
			}
		}

		e?.preventDefault();
		focusBestEl(x, "left", "right", "top", "bottom");
		if (y) _moveFocus({ x: 0, y }, cached, container);
	} else if (y) {
		focusBestEl(y, "top", "bottom", "left", "right");
	}
};

export const moveFocus = (
	vec: Vec2,
	container: HTMLElementType | undefined,
	e?: KeyboardEvent | React.KeyboardEvent
) => _moveFocus(vec, new Map(), container, e);
