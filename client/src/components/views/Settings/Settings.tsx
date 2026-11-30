import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import { WifiList } from "#components/WifiList/WifiList.tsx";
import { useViewReadyOnMount } from "#components/View/View.ctx.tsx";

import classes from "./Settings.module.scss";

export type SettingsProps = {
	readonly className?: string;
};

export const Settings: FC<SettingsProps> = memo(({ className }) => {
	useViewReadyOnMount();

	return (
		<div className={clsx("Settings", className, classes.root)}>
			<WifiList className={classes.wifi} />
		</div>
	);
});
