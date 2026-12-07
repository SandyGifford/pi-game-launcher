import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@mantine/core", () => ({
	Button: ({ children }: { children: ReactNode }) => <button>{children}</button>,
	Loader: () => null,
	Title: ({ children }: { children: ReactNode }) => <h1>{children}</h1>,
}));
vi.mock("@tanstack/react-query", () => ({
	useQuery: () => ({
		isFetching: false,
		data: [
			{
				name: "Gamepad",
				type: "input-gaming",
				mac: "00:11:22:33:44:55",
				paired: true,
				connected: false,
			},
			{
				name: "Headphones",
				type: "audio-headphones",
				mac: "AA:BB:CC:DD:EE:FF",
				paired: true,
				connected: true,
			},
		],
	}),
}));
vi.mock("#consts", () => ({
	BLUE_TOOTH_TYPE_CLIENT_META: {
		"input-gaming": { renderIcon: () => <span /> },
		"audio-headphones": { renderIcon: () => <span /> },
	},
}));
vi.mock("../ui/animated-list/components/AnimatedList/AnimatedList", () => ({
	AnimatedList: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("../ui/animated-list/components/AnimatedListItem/AnimatedListItem", () => ({
	AnimatedListItem: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

import { BluetoothList } from "./BluetoothList";

it("lists discovered devices with their connection status", () => {
	const markup = renderToStaticMarkup(<BluetoothList />);

	expect(markup).toContain("Bluetooth devices");
	expect(markup).toContain("Gamepad");
	expect(markup).toContain("00:11:22:33:44:55");
	expect(markup).toContain("Paired");
	expect(markup).toContain("Headphones");
	expect(markup).toContain("Connected");
});
