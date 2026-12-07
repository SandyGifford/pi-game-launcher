import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@mantine/core", () => ({
	Loader: () => null,
	Title: ({
		children,
		className,
		order,
	}: {
		children: ReactNode;
		className?: string;
		order?: number;
	}) => (
		<h2 className={className} data-order={order}>
			{children}
		</h2>
	),
}));

import { LoadingTitle } from "./LoadingTitle";
import classes from "./LoadingTitle.module.scss";

it("forwards Title props and applies the loading state", () => {
	const markup = renderToStaticMarkup(
		<LoadingTitle className="custom-title" order={3} loading>
			Devices
		</LoadingTitle>
	);

	expect(markup).toContain('class="LoadingTitle custom-title');
	expect(markup).toContain(classes["root--loading"]);
	expect(markup).toContain('data-order="3"');
	expect(markup).toContain("Devices");
});
