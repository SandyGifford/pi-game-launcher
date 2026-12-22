// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ComponentProps, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { connectBluetooth, getBluetoothList } = vi.hoisted(() => ({
	connectBluetooth: vi.fn(),
	getBluetoothList: vi.fn(),
}));
vi.mock("#api", () => ({ connectBluetooth, getBluetoothList }));
vi.mock("@mantine/core", () => ({
	Button: (props: ComponentProps<"button">) => <button {...props} />,
	Checkbox: ({ label, ...props }: ComponentProps<"input"> & { readonly label: string }) => (
		<label>
			<input type="checkbox" {...props} />
			{label}
		</label>
	),
	Collapse: ({ children, expanded }: { children: ReactNode; expanded: boolean }) =>
		expanded ? <div>{children}</div> : null,
	Loader: () => null,
	Text: ({ children, ...props }: ComponentProps<"span">) => <span {...props}>{children}</span>,
	Title: ({ children }: { children: ReactNode }) => <h1>{children}</h1>,
}));
vi.mock("#consts", () => ({
	BLUE_TOOTH_TYPE_CLIENT_META: {
		"input-gaming": { renderIcon: () => <span /> },
		"audio-headphones": { renderIcon: () => <span /> },
	},
}));
vi.mock("#components/ui/animated-list/components/AnimatedList/AnimatedList.tsx", () => ({
	AnimatedList: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("#components/ui/animated-list/components/AnimatedListItem/AnimatedListItem.tsx", () => ({
	AnimatedListItem: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

import { BluetoothList } from "./BluetoothList";

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;

const devices = [
	{
		name: "Gamepad",
		type: "input-gaming",
		mac: "00:11:22:33:44:55",
		paired: false,
		trusted: false,
		connected: false,
	},
	{
		name: "Headphones",
		type: "audio-headphones",
		mac: "AA:BB:CC:DD:EE:FF",
		paired: true,
		trusted: true,
		connected: true,
	},
];

beforeEach(() => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	connectBluetooth.mockReset();
	getBluetoothList.mockReset().mockResolvedValue(devices);
	queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	container = document.createElement("div");
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	queryClient.clear();
	vi.unstubAllGlobals();
});

const renderList = async () => {
	await act(async () => {
		root.render(
			<QueryClientProvider client={queryClient}>
				<BluetoothList />
			</QueryClientProvider>
		);
	});
	await waitForRender(() => expect(container.textContent).toContain("Gamepad"));
};

const waitForRender = (assertion: () => void) =>
	vi.waitFor(async () => {
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		assertion();
	});

const buttonFor = (name: string) => {
	const button = [...container.querySelectorAll("button")].find((item) =>
		item.textContent?.includes(name)
	);
	if (!button) throw new Error(`Missing device button: ${name}`);
	return button;
};

it("connects the selected device and refreshes the list on success", async () => {
	let finishConnection: () => void = () => {
		throw new Error("Connection has not started");
	};
	connectBluetooth.mockImplementation(
		() => new Promise<void>((resolve) => (finishConnection = resolve))
	);
	await renderList();

	expect(buttonFor("Headphones").disabled).toBe(true);
	await act(async () => buttonFor("Gamepad").click());
	await waitForRender(() => expect(buttonFor("Gamepad").textContent).toContain("Connecting..."));
	expect(connectBluetooth).toHaveBeenCalledExactlyOnceWith("00:11:22:33:44:55");
	expect(buttonFor("Gamepad").disabled).toBe(true);

	getBluetoothList.mockResolvedValue([
		{ ...devices[0], connected: true, trusted: true, paired: true },
		devices[1],
	]);
	await act(async () => finishConnection());
	await waitForRender(() => expect(buttonFor("Gamepad").textContent).toContain("Connected"));
	expect(getBluetoothList).toHaveBeenCalledTimes(2);
	expect(buttonFor("Gamepad").disabled).toBe(true);
});

it("shows a connection failure and lets the user retry", async () => {
	connectBluetooth.mockRejectedValueOnce(new Error("failure")).mockResolvedValueOnce(undefined);
	await renderList();

	await act(async () => buttonFor("Gamepad").click());
	await waitForRender(() =>
		expect(container.querySelector('[role="alert"]')?.textContent).toContain("Unable to connect")
	);
	expect(buttonFor("Gamepad").disabled).toBe(false);
	expect(getBluetoothList).toHaveBeenCalledTimes(2);

	await act(async () => buttonFor("Gamepad").click());
	await waitForRender(() => expect(connectBluetooth).toHaveBeenCalledTimes(2));
	await waitForRender(() => expect(container.querySelector('[role="alert"]')).toBeNull());
});
