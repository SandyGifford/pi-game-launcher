import { MantineProvider } from "@mantine/core";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { TextEntryProps } from "./TextEntry";

const { openModal, closeModal } = vi.hoisted(() => ({
	openModal: vi.fn(
		(_options: {
			children: ReactElement<TextEntryProps>;
			onClose: () => void;
			classNames?: { content?: string; body?: string };
		}) => "modal-id"
	),
	closeModal: vi.fn(),
}));
vi.mock("@mantine/modals", () => ({ useModals: () => ({ openModal, closeModal }) }));

import { TextEntry, useTextEntry } from "./TextEntry";

beforeEach(() => {
	openModal.mockClear();
	closeModal.mockClear();
});

it("renders a password entry with submit and cancel controls", () => {
	const html = renderToStaticMarkup(
		<MantineProvider env="test">
			<TextEntry type="password" label="Password" />
		</MantineProvider>
	);
	expect(html).toContain('type="password"');
	expect(html).toContain('aria-label="Submit"');
	expect(html).toContain('aria-label="Cancel"');
});

it("submits a value and does not report cancellation when the modal closes", () => {
	const onSubmit = vi.fn();
	const onCancel = vi.fn();
	const onClose = vi.fn();
	const Consumer = () => {
		const open = useTextEntry({ onSubmit, onCancel, onClose });
		open();
		return null;
	};
	renderToStaticMarkup(<Consumer />);
	const modal = openModal.mock.calls[0]?.[0];
	if (!modal) throw new Error("Modal was not opened");
	expect(modal.classNames).toEqual(
		expect.objectContaining({ content: expect.any(String), body: expect.any(String) })
	);
	modal.children.props.onSubmit?.("secret");
	modal.onClose();
	expect(closeModal).toHaveBeenCalledWith("modal-id");
	expect(onSubmit).toHaveBeenCalledWith("secret");
	expect(onClose).toHaveBeenCalledWith("secret");
	expect(onCancel).not.toHaveBeenCalled();
});

it("reports cancellation when the modal is dismissed", () => {
	const onSubmit = vi.fn();
	const onCancel = vi.fn();
	const onClose = vi.fn();
	const Consumer = () => {
		const open = useTextEntry({ onSubmit, onCancel, onClose });
		open();
		return null;
	};
	renderToStaticMarkup(<Consumer />);
	const modal = openModal.mock.calls[0]?.[0];
	if (!modal) throw new Error("Modal was not opened");
	modal.children.props.onCancel?.();
	modal.onClose();
	expect(closeModal).toHaveBeenCalledWith("modal-id");
	expect(onCancel).toHaveBeenCalledOnce();
	expect(onClose).toHaveBeenCalledWith("");
	expect(onSubmit).not.toHaveBeenCalled();
});
