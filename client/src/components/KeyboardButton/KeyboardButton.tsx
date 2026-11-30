import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import { Button, type ButtonProps } from "@mantine/core";

import classes from "./KeyboardButton.module.scss";

export type KeyboardButtonProps = ButtonProps;

export const KeyboardButton: FC<KeyboardButtonProps> = memo(({ children, className, ...rest }) => {
	return (
		<Button className={clsx("KeyboardButton", className, classes.root)} {...rest}>
			{children}
		</Button>
	);
});
