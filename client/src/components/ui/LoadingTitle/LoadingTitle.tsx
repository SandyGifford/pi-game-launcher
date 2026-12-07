import { Loader, Title } from "@mantine/core";
import type { TitleProps } from "@mantine/core";
import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";

import classes from "./LoadingTitle.module.scss";

export type LoadingTitleProps = TitleProps & {
	readonly loading?: boolean;
};

export const LoadingTitle: FC<LoadingTitleProps> = memo(
	({ children, className, loading = false, ...titleProps }) => (
		<Title
			className={clsx("LoadingTitle", className, classes.root, loading && classes["root--loading"])}
			{...titleProps}
		>
			<span className={classes.text}>{children}</span>{" "}
			<Loader className={classes.loader} size="sm" />
		</Title>
	)
);
