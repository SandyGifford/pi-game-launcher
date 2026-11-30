import { Button, Collapse, Loader } from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import { connectWifi, getWifiList } from "#api";
import { AnimatedList } from "#components/ui/animated-list/components/AnimatedList/AnimatedList.tsx";
import { AnimatedListItem } from "#components/ui/animated-list/components/AnimatedListItem/AnimatedListItem.tsx";
import { Signal } from "#components/ui/Signal/Signal.tsx";
import { IconLock } from "@tabler/icons-react";
import { useTextEntry } from "#components/ui/TextEntry/TextEntry.tsx";

import classes from "./WifiList.module.scss";

export type WifiListProps = {
	readonly className?: string;
};

export const WifiList: FC<WifiListProps> = memo(({ className }) => {
	const openPassword = useTextEntry({ type: "password", required: true });
	const queryClient = useQueryClient();
	const connection = useMutation({
		mutationFn: ({
			bssid,
			password,
		}: {
			bssid: Parameters<typeof connectWifi>[0];
			password?: string;
		}) => connectWifi(bssid, password),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wifi-list"] }),
	});
	const { data, isFetching } = useQuery({
		queryKey: ["wifi-list"],
		queryFn: getWifiList,
		refetchOnMount: true,
		refetchOnWindowFocus: true,
		refetchInterval: 10000,
	});

	return (
		<div className={clsx("WifiList", className, classes.root)}>
			<h1 className={clsx(classes.header, isFetching && classes["header--loading"])}>
				<span className={classes.header__text}>Available WiFi networks</span>{" "}
				<Loader className={clsx(classes.header__loader)} size="sm" />
			</h1>
			<Collapse expanded={connection.isError}>
				<p role="alert">Unable to connect to the Wi-Fi network. Please try again.</p>
			</Collapse>
			<AnimatedList>
				{data
					?.filter(({ hidden }) => !hidden)
					.map(({ ssid, bssid, inUse, security, signal }) => (
						<AnimatedListItem key={bssid}>
							<Button
								variant="subtle"
								disabled={inUse || connection.isPending}
								onClick={() => {
									connection.reset();
									if (security.length) {
										openPassword({
											label: `Password for ${ssid}`,
											// onSubmit: (password) => connection.mutate({ bssid, password }),
										});
									} else {
										connection.mutate({ bssid });
									}
								}}
							>
								<div className={classes.inUse}>{inUse && "•"}</div>
								<div className={classes.ssid}>{ssid}</div>
								<div className={classes.security}>
									{security.length ? <IconLock size="small" stroke={1} /> : undefined}
								</div>
								<Signal className={classes.signal} strength={signal} />
							</Button>
						</AnimatedListItem>
					))}
			</AnimatedList>
		</div>
	);
});
