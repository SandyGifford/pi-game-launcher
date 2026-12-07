import { mapObject, mapToObject, type BluetoothDevice, type MacAddress } from "@repo/shared";
import { isBluetoothDevice, isBluetoothDeviceType, isMacAddress, launchProcess } from "./utils.ts";

export const connectBluetooth = async (macAddress: MacAddress): Promise<void> => {
	const { stdout } = await launchProcess("bluetoothctl", ["info", macAddress]);
	const paired = /^\s*Paired:\s*yes\s*$/im.test(stdout);

	if (!paired) await launchProcess("bluetoothctl", ["pair", macAddress]);
	await launchProcess("bluetoothctl", ["trust", macAddress]);
	await launchProcess("bluetoothctl", ["connect", macAddress]);
};

const FIELD_META: {
	readonly [FIELD in Exclude<keyof BluetoothDevice, "mac" | "name">]: {
		readonly cliField: string;
		readonly parse: (value: string) => BluetoothDevice[FIELD] | null;
		readonly defaultValue?: BluetoothDevice[FIELD];
	};
} = {
	type: {
		cliField: "Icon",
		parse: (value) => (isBluetoothDeviceType(value) ? value : null),
		defaultValue: "generic",
	},
	connected: {
		cliField: "Connected",
		parse: (value) => value === "yes",
		defaultValue: false,
	},
	paired: {
		cliField: "Paired",
		parse: (value) => value === "yes",
		defaultValue: false,
	},
	trusted: {
		cliField: "Trusted",
		parse: (value) => value === "yes",
		defaultValue: false,
	},
};

const DEFAULT_VALUES = mapObject(FIELD_META, ([field, { defaultValue }]) =>
	defaultValue === undefined ? undefined : [field, defaultValue]
);

const CLI_FIELD_TO_FIELD = mapObject(FIELD_META, ([field, { cliField }]) => [cliField, field]);

export const getBluetoothList = async (): Promise<readonly BluetoothDevice[]> =>
	(
		await Promise.all(
			(await launchProcess("bluetoothctl", ["devices"])).stdout.split("\n").map((line) => {
				const [, macAddress, deviceName] =
					line.match(/^Device ((?:[0-9a-f]{2}:){5}[0-9a-f]{2}) (.*)$/i) || [];

				if (!isMacAddress(macAddress)) return;

				return (
					launchProcess("bluetoothctl", ["info", macAddress])
						.then((res) => ({
							...DEFAULT_VALUES,
							mac: macAddress,
							name: deviceName ?? "",
							...mapToObject(
								(res.stdout.replace(/^.*?\n/, "").match(/^\s*(.+): (.+)$/gim) || []).map((line) =>
									line.split(/:(.*)/).map((i) => i.trim())
								),
								([cliField, cliVal]) => {
									if (!cliField || typeof cliVal !== "string") return;
									const field = CLI_FIELD_TO_FIELD[cliField];
									if (!field || !FIELD_META[field]) return;
									const value = FIELD_META[field].parse(cliVal);
									if (value === null) return;
									return [field, value];
								}
							),
						}))
						// fallback to empty so we don't lose everything over a single failed call, the filter will pick it up
						.catch(() => ({}))
				);
			})
		)
	).filter(isBluetoothDevice);
