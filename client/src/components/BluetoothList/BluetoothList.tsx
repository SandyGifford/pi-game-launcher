import { Button } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import { getBluetoothList } from "#api";
import { BLUE_TOOTH_TYPE_CLIENT_META } from "#consts";
import { AnimatedList } from "#components/ui/animated-list/components/AnimatedList/AnimatedList.tsx";
import { AnimatedListItem } from "#components/ui/animated-list/components/AnimatedListItem/AnimatedListItem.tsx";
import { LoadingTitle } from "#components/ui/LoadingTitle/LoadingTitle.tsx";

import classes from "./BluetoothList.module.scss";

export type BluetoothListProps = {
	readonly className?: string;
};

export const BluetoothList: FC<BluetoothListProps> = memo(({ className }) => {
	const { data, isFetching } = useQuery({
		queryKey: ["bluetooth-list"],
		queryFn: getBluetoothList,
		refetchOnMount: true,
		refetchOnWindowFocus: true,
		refetchInterval: 10000,
	});

	return (
		<div className={clsx("BluetoothList", className, classes.root)}>
			<LoadingTitle loading={isFetching}>Bluetooth devices</LoadingTitle>
			<AnimatedList>
				{data?.map(({ name, mac, type, paired, connected }) => (
					<AnimatedListItem key={mac}>
						<Button className={classes.device} variant="subtle">
							<span className={classes.icon}>{BLUE_TOOTH_TYPE_CLIENT_META[type].renderIcon()}</span>
							<div className={classes.details}>
								<div className={classes.name}>{name}</div>
								<div className={classes.mac}>{mac}</div>
							</div>
							<div className={classes.status}>
								{(() => {
									if (paired) return "Paired";
									if (connected) return "Connected";
									return "Available";
								})()}
							</div>
						</Button>
					</AnimatedListItem>
				))}
			</AnimatedList>
		</div>
	);
});
