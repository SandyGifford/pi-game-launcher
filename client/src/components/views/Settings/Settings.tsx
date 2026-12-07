import { useViewReadyOnMount } from "#components/View/View.ctx.tsx";
import { BluetoothList } from "#components/BluetoothList/BluetoothList.tsx";
import { WifiList } from "#components/WifiList/WifiList.tsx";
import clsx from "clsx";
import type { FC } from "react";
import { memo } from "react";
import { Accordion } from "@mantine/core";
import { IconWifi } from "@tabler/icons-react";
import { IconBluetooth } from "@tabler/icons-react";
import classes from "./Settings.module.scss";

export type SettingsProps = {
	readonly className?: string;
};

export const Settings: FC<SettingsProps> = memo(({ className }) => {
	useViewReadyOnMount();

	return (
		<div className={clsx("Settings", className, classes.root)}>
			<Accordion order={3} keepMounted={false}>
				<Accordion.Item value="wifi">
					<Accordion.Control icon={<IconWifi />}>Wifi</Accordion.Control>
					<Accordion.Panel>
						<WifiList />
					</Accordion.Panel>
				</Accordion.Item>
				<Accordion.Item value="bt">
					<Accordion.Control icon={<IconBluetooth />}>Bluetooth</Accordion.Control>
					<Accordion.Panel>
						<BluetoothList />
					</Accordion.Panel>
				</Accordion.Item>
			</Accordion>
		</div>
	);
});
