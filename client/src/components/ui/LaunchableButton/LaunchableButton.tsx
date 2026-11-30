import type { Launchable } from "@repo/shared";
import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import {
  ButtonGroupButton,
  type ButtonGroupButtonProps,
} from "#components/ui/button-group/components/ButtonGroupButton/ButtonGroupButton.tsx";
import { launch } from "#api";

import classes from "./LaunchableButton.module.scss";

export type LaunchableButtonProps = {
  readonly launchable: Launchable;
} & Omit<ButtonGroupButtonProps, "thinkingId" | "children">;

export const LaunchableButton: FC<LaunchableButtonProps> = memo(
  ({ className, launchable: { id, iconPath, title }, onClick, ...rest }) => {
    return (
      <ButtonGroupButton
        className={clsx("LaunchableButton", className, classes.root)}
        classNames={{ inner: classes.inner, label: classes.label }}
        onClick={async (e) => {
          await launch(id);
          await onClick?.(e);
        }}
        thinkingId={id}
        {...rest}
      >
        <img className={classes.icon} src={`/icons/${iconPath}`} />
        <span className={classes.title}>{title}</span>
      </ButtonGroupButton>
    );
  }
);

LaunchableButton.displayName = "LaunchableButton";
