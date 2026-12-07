import type { ButtonProps } from "@mantine/core";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

const { mutate, reset, openPassword, buttons } = vi.hoisted(() => ({
	mutate: vi.fn(),
	reset: vi.fn(),
	openPassword: vi.fn((_options: { onSubmit: (password: string) => void }) => {}),
	buttons: [] as (ButtonProps & ComponentPropsWithoutRef<"button">)[],
}));

vi.mock("@mantine/core", () => ({
	Button: (props: ButtonProps & ComponentPropsWithoutRef<"button">) => {
		buttons.push(props);
		return <button>{props.children}</button>;
	},
	Collapse: ({ children }: { children: ReactNode }) => <>{children}</>,
	Loader: () => null,
	Title: ({ children }: { children: ReactNode }) => <h1>{children}</h1>,
}));
vi.mock("@tanstack/react-query", () => ({
	useQueryClient: () => ({ invalidateQueries: vi.fn() }),
	useMutation: () => ({ mutate, reset, isPending: false, isError: false }),
	useQuery: () => ({
		isFetching: false,
		data: [
			{ ssid: "Open", bssid: "00:00:00:00:00:01", security: [], signal: 1 },
			{ ssid: "Secure", bssid: "00:00:00:00:00:02", security: ["WPA2"], signal: 1 },
		],
	}),
}));
vi.mock("../ui/TextEntry/TextEntry", () => ({ useTextEntry: () => openPassword }));
vi.mock("../animated-list/components/AnimatedList/AnimatedList", () => ({
	AnimatedList: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("../animated-list/components/AnimatedListItem/AnimatedListItem", () => ({
	AnimatedListItem: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("../Signal/Signal", () => ({ Signal: () => null }));

import { WifiList } from "./WifiList";

beforeEach(() => {
	buttons.length = 0;
	mutate.mockClear();
	openPassword.mockClear();
});

it("connects open networks directly and prompts before connecting secured networks", () => {
	renderToStaticMarkup(<WifiList />);
	buttons[0]?.onClick?.({} as React.MouseEvent<HTMLButtonElement>);
	expect(mutate).toHaveBeenCalledWith({ bssid: "00:00:00:00:00:01" });
	expect(openPassword).not.toHaveBeenCalled();

	buttons[1]?.onClick?.({} as React.MouseEvent<HTMLButtonElement>);
	expect(openPassword).toHaveBeenCalledOnce();
	expect(mutate).toHaveBeenCalledTimes(1);
	openPassword.mock.calls[0]?.[0].onSubmit("secret");
	expect(mutate).toHaveBeenLastCalledWith({ bssid: "00:00:00:00:00:02", password: "secret" });
});
