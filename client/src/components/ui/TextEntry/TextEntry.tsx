import { useCallbackStable } from "#hooks/useCallbackStable.hook.ts";
import { useEventDispatcher } from "@sandy-likes-code/event-dispatcher.react";
import { getDispatcherForButton } from "@sandy-likes-code/event-dispatcher.gamepad";
import {
	ArtificialCaretInput,
	type ArtificialCaretInputProps,
} from "#src/components/ArtificialCaretInput/ArtificialCaretInput.tsx";
import { Keyboard } from "#src/components/Keyboard/Keyboard.tsx";
import { KeyboardButton } from "#src/components/KeyboardButton/KeyboardButton.tsx";
import { ActionIcon, Group } from "@mantine/core";
import { useModals } from "@mantine/modals";
import { IconCheck, IconX } from "@tabler/icons-react";
import clsx from "clsx";
import type { ReactElement, Ref } from "react";
import { forwardRef, memo, useState } from "react";
import classes from "./TextEntry.module.scss";

const faceRight = getDispatcherForButton("FACE_RIGHT");

export type TextEntryCompleteHandler = (value: string) => unknown;

export type TextEntryChild = ReactElement<{ readonly ref?: Ref<HTMLElement> }>;

export type TextEntrySubmitHandler = (value: string) => unknown;
export type TextEntryCancelHandler = () => unknown;

export type TextEntryProps = {
	readonly className?: string;
	readonly defaultValue?: string;
	readonly onSubmit?: TextEntrySubmitHandler;
	readonly onCancel?: TextEntryCancelHandler;
} & Omit<
	ArtificialCaretInputProps,
	"value" | "onChange" | "caretIndex" | "onCaretIndexChange" | "onSubmit"
> & { readonly onChange?: (value: string) => void };

export const TextEntry = memo(
	forwardRef<HTMLInputElement, TextEntryProps>(
		({ className, style, defaultValue = "", onCancel, onSubmit, onChange, ...rest }, extRef) => {
			const initialValue = defaultValue.replace(/[\r\n]/g, "");
			const [value, setValue] = useState(initialValue);
			const [caretIndex, setCaretIndex] = useState(initialValue.length);
			const handleChange = useCallbackStable((nextValue: string) => {
				setValue(nextValue);
				onChange?.(nextValue);
			});

			const handleSubmit = useCallbackStable(() => onSubmit?.(value));
			useEventDispatcher(faceRight, ({ value: { pressed }, stopPropagation }) => {
				stopPropagation();
				if (pressed) onCancel?.();
			});
			return (
				<>
					<ArtificialCaretInput
						className={clsx("TextEntry", className, classes.root)}
						ref={extRef}
						size="xl"
						style={style}
						data-autofocus
						onChange={handleChange}
						value={value}
						caretIndex={caretIndex}
						onCaretIndexChange={setCaretIndex}
						rightSectionWidth="auto"
						rightSection={
							<Group mr="md" wrap="nowrap">
								<ActionIcon aria-label="Submit" onClick={handleSubmit}>
									<IconCheck />
								</ActionIcon>
								<ActionIcon aria-label="Cancel" onClick={onCancel}>
									<IconX />
								</ActionIcon>
							</Group>
						}
						{...rest}
					/>
					<Keyboard
						className={classes.keyboard}
						components={{ key: KeyboardButton }}
						value={value}
						onChange={handleChange}
						caretIndex={caretIndex}
						onCaretIndexChange={setCaretIndex}
					/>
				</>
			);
		}
	)
);

export type UseTextEntryProps = TextEntryProps & { readonly onClose?: (value: string) => unknown };

export const useTextEntry = (hookProps: UseTextEntryProps = {}) => {
	const { openModal, closeModal } = useModals();
	return useCallbackStable((props: UseTextEntryProps = {}) => {
		const { onCancel, onClose, onSubmit, defaultValue = "", ...rest } = { ...hookProps, ...props };
		let submitted = false;

		const handleSubmit: TextEntrySubmitHandler = (value) => {
			submitted = true;
			closeModal(id);
			onClose?.(value);
			onSubmit?.(value);
		};

		const id = openModal({
			classNames: {
				content: classes.modalContent,
				body: classes.modalBody,
				header: classes.modalHeader,
			},
			withCloseButton: false,
			fullScreen: true,
			onClose: () => {
				if (!submitted) {
					onClose?.(defaultValue);
					onCancel?.();
				}
			},
			children: (
				<TextEntry
					onCancel={() => closeModal(id)}
					defaultValue={defaultValue}
					onSubmit={handleSubmit}
					{...rest}
				/>
			),
		});
	});
};
