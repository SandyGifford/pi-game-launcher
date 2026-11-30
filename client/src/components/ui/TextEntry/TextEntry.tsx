import { useCallbackStable } from "#hooks/useCallbackStable.hook.ts";
import { Keyboard } from "#src/components/Keyboard/Keyboard.tsx";
import { KeyboardButton } from "#src/components/KeyboardButton/KeyboardButton.tsx";
import { ActionIcon, Group, TextInput, type TextInputProps } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import { IconCheck, IconX } from "@tabler/icons-react";
import clsx from "clsx";
import type { ChangeEventHandler, ReactElement, Ref } from "react";
import { forwardRef, memo, useRef, useState } from "react";
import classes from "./TextEntry.module.scss";

export type TextEntryCompleteHandler = (value: string) => unknown;

export type TextEntryChild = ReactElement<{ readonly ref?: Ref<HTMLElement> }>;

export type TextEntrySubmitHandler = (value: string) => unknown;
export type TextEntryCancelHandler = () => unknown;

export type TextEntryProps = {
	readonly className?: string;
	readonly defaultValue?: string;
	readonly onSubmit?: TextEntrySubmitHandler;
	readonly onCancel?: TextEntryCancelHandler;
} & Omit<TextInputProps, "children" | "value" | "defaultValue" | "onSubmit">;

export const TextEntry = memo(
	forwardRef<HTMLInputElement, TextEntryProps>(
		({ className, style, defaultValue = "", onCancel, onSubmit, onChange, ...rest }, extRef) => {
			const [value, setValue] = useState(defaultValue);
			const intRef = useRef<HTMLInputElement>(null);

			const handleChange = useCallbackStable<ChangeEventHandler<HTMLInputElement>>((e) => {
				setValue(e.target.value);
				onChange?.(e);
			});

			const handleSubmit = useCallbackStable(() => onSubmit?.(value));

			return (
				<>
					<TextInput
						className={clsx("TextEntry", className, classes.root)}
						ref={useMergedRef(extRef, intRef)}
						size="xl"
						style={style}
						data-autofocus
						onChange={handleChange}
						value={value}
						rightSectionWidth="auto"
						rightSection={
							<Group mr="md" wrap="nowrap">
								<ActionIcon onClick={handleSubmit}>
									<IconCheck />
								</ActionIcon>
								<ActionIcon onClick={onCancel}>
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
						onChange={setValue}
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
