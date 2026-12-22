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

	const { trusted, untrusted } = useMemo(() => {
		const { trusted = [], untrusted = [] } = groupBy(data || [], ({ trusted, type, name }) => {
			if (!showUnlikely && (type === "generic" || name === undefined)) return undefined;
			return trusted ? "trusted" : "untrusted";
		});

		return {
			trusted: Object.freeze(trusted.toSorted(conectedCompareFn)),
			untrusted: Object.freeze(untrusted.toSorted(conectedCompareFn)),
		};
	}, [data, showUnlikely]);

	const renderList = (name: ReactNode, list: readonly BluetoothDevice[]) =>
		list.length ? (
			<AnimatedList>
				{list.map(({ name, mac, type, connected }) => (
					<AnimatedListItem key={mac}>
						<Button
							className={classes.device}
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
			<Text size="xs">There are no {name} available</Text>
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
				Paired devices
			</LoadingTitle>
			{renderList("paired devices", trusted)}
			<Title order={5}>Other devices</Title>
			{renderList("devices", untrusted)}
		</div>
	);
});
