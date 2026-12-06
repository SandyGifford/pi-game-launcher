import { useCallbackStable } from "#hooks/useCallbackStable.hook.ts";
import { useElementHandler } from "#hooks/useElementHandler.ts";
import { useWindowHandler } from "#hooks/useWindowHandler.hook.ts";
import type { Vec2 } from "#types/vec2.types.ts";
import { InputBase, type InputBaseProps } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import clsx from "clsx";
import type { ComponentPropsWithoutRef } from "react";
import { cloneElement, forwardRef, memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import classes from "./ArtificialCaretInput.module.scss";

export type ArtificialCaretInputProps = InputBaseProps &
	Omit<
		ComponentPropsWithoutRef<"input">,
		keyof InputBaseProps | "children" | "onChange" | "defaultValue" | "value"
	> & {
		readonly value: string;
		readonly onChange: (value: string) => void;
		readonly caretIndex: number;
		readonly onCaretIndexChange: (index: number) => void;
	};

export const ArtificialCaretInput = memo(
	forwardRef<HTMLDivElement, ArtificialCaretInputProps>(
		(
			{
				value,
				onChange,
				caretIndex,
				onCaretIndexChange,
				type = "text",
				classNames,
				onSelect,
				onFocus,
				onBlur,
				onPointerDown,
				onPointerUp,
				onPointerCancel,
				...rest
			},
			ref
		) => {
			const [inputEl, setInputEl] = useState<HTMLInputElement | null>(null);
			const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
			const [caretPosition, setCaretPosition] = useState<(Vec2 & { height: number }) | undefined>();
			const caretRootRef = useRef<HTMLDivElement>(null);
			const mirrorRef = useRef<HTMLDivElement>(null);
			const lastNativeIndex = useRef<number | undefined>(undefined);
			const lastNativeValue = useRef(value);
			const pointerFocus = useRef(false);
			const mergedRootRef = useMergedRef(ref, setRootEl);

			const mirrorValue = useMemo(
				() =>
					type === "password"
						? value
								.split("")
								.map(() => "•")
								.join("")
						: value,
				[type, value]
			);

			const readSelection = useCallbackStable((input: HTMLInputElement) => {
				const { selectionStart, selectionEnd } = input;
				if (selectionStart === null || selectionStart !== selectionEnd) return;
				lastNativeIndex.current = selectionStart;
				lastNativeValue.current = input.value;
				onCaretIndexChange(selectionStart);
			});

			useLayoutEffect(() => {
				if (!inputEl) return;
				if (
					document.activeElement === inputEl &&
					(caretIndex !== lastNativeIndex.current || value !== lastNativeValue.current)
				) {
					inputEl.setSelectionRange(caretIndex, caretIndex);
					lastNativeIndex.current = inputEl.selectionStart ?? undefined;
				}
				lastNativeValue.current = value;
			}, [inputEl, value, caretIndex]);

			const updateCaret = useCallbackStable((keepCaretVisible: boolean) => {
				const mirrorEl = mirrorRef.current;

				if (!inputEl || !mirrorEl || !rootEl || !mirrorEl.firstChild) return;

				const fieldRect = inputEl.getBoundingClientRect();
				const rootRect = rootEl.getBoundingClientRect();
				const style = getComputedStyle(inputEl);
				mirrorEl.scrollLeft = inputEl.scrollLeft;

				const range = document.createRange();
				range.setStart(mirrorEl.firstChild, Math.max(0, Math.min(caretIndex, value.length ?? 0)));
				range.collapse(true);
				let rect = range.getBoundingClientRect();
				if (keepCaretVisible && rect.height) {
					const left =
						fieldRect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
					const right =
						fieldRect.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
					if (rect.left < left) inputEl.scrollLeft += rect.left - left;
					else if (rect.left > right) inputEl.scrollLeft += rect.left - right;
					mirrorEl.scrollLeft = inputEl.scrollLeft;
					rect = range.getBoundingClientRect();
				}
				setCaretPosition({
					x: rect.left - rootRect.left,
					y: rect.top - rootRect.top,
					height: rect.height,
				});
			});

			useElementHandler(() => updateCaret(false), [updateCaret], inputEl, "scroll");
			useWindowHandler(() => updateCaret(true), [updateCaret], "resize");

			useLayoutEffect(() => {
				if (!inputEl || !caretRootRef.current) return;
				updateCaret(true);
				const updateOnResize = () => updateCaret(true);
				const frame = requestAnimationFrame(updateOnResize);
				const observer = new ResizeObserver(updateOnResize);
				observer.observe(inputEl);
				return () => {
					cancelAnimationFrame(frame);
					observer.disconnect();
				};
			}, [inputEl, caretIndex, value, updateCaret]);

			const input = (
				<InputBase
					{...rest}
					ref={setInputEl}
					type={type}
					value={value}
					classNames={(theme, props, ctx) => {
						const resolved =
							typeof classNames === "function" ? classNames(theme, props, ctx) : classNames;
						return {
							...resolved,
							input: clsx(resolved?.input, classes.input),
							wrapper: clsx(resolved?.wrapper, classes.wrapper),
						};
					}}
					onChange={(event) => {
						readSelection(event.currentTarget);
						onChange(event.currentTarget.value);
					}}
					onSelect={(event) => {
						readSelection(event.currentTarget);
						onSelect?.(event);
					}}
					onFocus={(event) => {
						if (!pointerFocus.current) {
							event.currentTarget.setSelectionRange(caretIndex, caretIndex);
							readSelection(event.currentTarget);
						}
						onFocus?.(event);
					}}
					onBlur={(event) => {
						readSelection(event.currentTarget);
						pointerFocus.current = false;
						onBlur?.(event);
					}}
					onPointerDown={(event) => {
						pointerFocus.current = true;
						onPointerDown?.(event);
					}}
					onPointerUp={(event) => {
						pointerFocus.current = false;
						onPointerUp?.(event);
					}}
					onPointerCancel={(event) => {
						pointerFocus.current = false;
						onPointerCancel?.(event);
					}}
				/>
			);

			return (
				<div className={classes.root} ref={mergedRootRef}>
					<div
						aria-hidden
						className={clsx(classes.caretRoot, !caretPosition && classes["caretRoot--hidden"])}
						ref={caretRootRef}
						style={{
							"--ArtificialCaret--height": caretPosition ? `${caretPosition.height}px` : undefined,
							"--ArtificialCaret--x": caretPosition ? `${caretPosition.x}px` : undefined,
							"--ArtificialCaret--y": caretPosition ? `${caretPosition.y}px` : undefined,
						}}
					>
						<div className={classes.caret} />
					</div>
					{input}
					<div aria-hidden inert className={classes.mirror}>
						{cloneElement(
							input,
							{
								component: "div",
								ref: mirrorRef,
								id: undefined,
								type: undefined,
								value: undefined,
								autoFocus: undefined,
								"data-autofocus": undefined,
								onChange: undefined,
								onSelect: undefined,
								onFocus: undefined,
								onBlur: undefined,
								onPointerDown: undefined,
								onPointerUp: undefined,
								onPointerCancel: undefined,
								onScroll: undefined,
								onScrollCapture: undefined,
							},
							mirrorValue + "\u200b"
						)}
					</div>
				</div>
			);
		}
	)
);
