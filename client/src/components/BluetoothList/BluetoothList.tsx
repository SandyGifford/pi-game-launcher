import { connectBluetooth, getBluetoothList } from "#api";
import { AnimatedList } from "#components/ui/animated-list/components/AnimatedList/AnimatedList.tsx";
import { AnimatedListItem } from "#components/ui/animated-list/components/AnimatedListItem/AnimatedListItem.tsx";
import { LoadingTitle } from "#components/ui/LoadingTitle/LoadingTitle.tsx";
import { BLUE_TOOTH_TYPE_CLIENT_META } from "#consts";
import { Button, Checkbox, Collapse, Text, Title } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { groupBy, type BluetoothDevice } from "@repo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import type { FC, ReactNode } from "react";
import { memo, useMemo } from "react";
import classes from "./BluetoothList.module.scss";

const conectedCompareFn = (a: BluetoothDevice, b: BluetoothDevice) =>
	(b.connected ? 1 : 0) - (a.connected ? 1 : 0);

export type BluetoothListProps = {
	readonly className?: string;
};

export const BluetoothList: FC<BluetoothListProps> = memo(({ className }) => {
	const [showUnlikely, setShowUnlikely] = useLocalStorage({
		defaultValue: false,
		key: "BluetoothList.showUnlikely",
	});
	const queryClient = useQueryClient();
	const connection = useMutation({
		mutationFn: (mac: Parameters<typeof connectBluetooth>[0]) => connectBluetooth(mac),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["bluetooth-list"] }),
	});
	const { data, isFetching } = useQuery({
		queryKey: ["bluetooth-list"],
		queryFn: getBluetoothList,
		refetchOnMount: true,
		refetchOnWindowFocus: true,
		refetchInterval: 2000,
	});

	const { myDevices, nearbyDevices } = useMemo(() => {
		const { myDevices = [], nearbyDevices = [] } = groupBy(
			data || [],
			({ trusted, connected, paired, type, name }) => {
				if (!showUnlikely && (type === "generic" || name === undefined)) return undefined;
				return trusted || connected || paired ? "myDevices" : "nearbyDevices";
			}
		);

		return {
			myDevices: Object.freeze(myDevices.toSorted(conectedCompareFn)),
			nearbyDevices: Object.freeze(nearbyDevices.toSorted(conectedCompareFn)),
		};
	}, [data, showUnlikely]);

	const renderList = (list: readonly BluetoothDevice[], emptyMessage: ReactNode) =>
		list.length ? (
			<AnimatedList>
				{list.map(({ name, mac, type, connected }) => (
					<AnimatedListItem key={mac}>
						<Button
							className={clsx(classes.device, connected && classes["device--connected"])}
							variant="subtle"
							disabled={connected || connection.isPending}
							onClick={() => connection.mutate(mac)}
						>
							<span className={classes.icon}>{BLUE_TOOTH_TYPE_CLIENT_META[type].renderIcon()}</span>
							<div className={classes.details}>
								<div className={classes.name}>{name}</div>
								<div className={classes.mac}>{mac}</div>
							</div>
							<div className={classes.status}>
								{connection.isPending && connection.variables === mac
									? "Connecting..."
									: connected && "Connected"}
							</div>
						</Button>
					</AnimatedListItem>
				))}
			</AnimatedList>
		) : (
			<Text size="xs">{emptyMessage}</Text>
		);

	return (
		<div className={clsx("BluetoothList", className, classes.root)}>
			<Checkbox
				className={classes.showUnlikely}
				label="Show unlikely devices"
				size="xs"
				checked={showUnlikely}
				onChange={() => setShowUnlikely((v) => !v)}
			/>
			<Collapse expanded={connection.isError}>
				<Text role="alert" c="error">
					Unable to connect to the Bluetooth device. Please try again.
				</Text>
			</Collapse>
			<LoadingTitle order={5} loading={isFetching}>
				My devices
			</LoadingTitle>
			{renderList(myDevices, "You haven't connected any devices yet")}
			<Title order={5}>Other devices</Title>
			{renderList(nearbyDevices, "No nearby devices")}
		</div>
	);
});
