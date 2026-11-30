import type { FC } from "react";
import { memo } from "react";
import clsx from "clsx";
import { useMarkViewAsReady } from "#components/View/View.ctx.tsx";

import classes from "./WebView.module.scss";

export type WebViewProps = {
	readonly className?: string;
	readonly url: string;
};

export const WebView: FC<WebViewProps> = memo(({ className, url }) => {
	const markViewAsReady = useMarkViewAsReady();
	return (
		<iframe
			className={clsx("WebView", className, classes.root)}
			onLoad={markViewAsReady}
			src={url}
		/>
	);
});

WebView.displayName = "WebView";
