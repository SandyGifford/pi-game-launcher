import { typedKeys, type BluetoothDevice } from "@repo/shared";
import { isBluetoothDevice, isBluetoothDeviceType, isMacAddress, launchProcess } from "./utils.ts";

const FIELD_META: {
	readonly [FIELD in keyof BluetoothDevice]?: {
		readonly cliField: string;
		readonly parse: (value: string) => BluetoothDevice[FIELD] | null;
	};
} = {
	name: {
		cliField: "Name",
		parse: (value) => value,
	},
	type: {
		cliField: "Icon",
		parse: (value) => (isBluetoothDeviceType(value) ? value : "generic"),
	},
	connected: {
		cliField: "Connected",
		parse: (value) => value === "yes",
	},
	paired: {
		cliField: "Paired",
		parse: (value) => value === "yes",
	},
};

const CLI_FIELD_TO_FIELD = typedKeys(FIELD_META).reduce(
	(map, field) => (FIELD_META[field] ? { ...map, [FIELD_META[field].cliField]: field } : map),
	{} as {
		readonly [CLI_FIELD in string]: keyof BluetoothDevice;
	}
);

export const getBluetoothList = async (): Promise<readonly BluetoothDevice[]> =>
	(
		await Promise.all(
			(await launchProcess("bluetoothctl", ["devices"])).stdout.split("\n").map((line) => {
				const [, macAddress, deviceName] =
					line.match(/^Device ((?:[0-9a-f]{2}:){5}[0-9a-f]{2}) (.*)$/i) || [];

				if (!isMacAddress(macAddress)) return;

				return (
					launchProcess("bluetoothctl", ["info", macAddress])
						.then((res) =>
							(res.stdout.replace(/^.*?\n/, "").match(/^\s*(.+): (.+)$/gim) || [])
								.map((line) => line.split(/:(.*)/).map((i) => i.trim()))
								.reduce(
									(device, [cliField, cliVal]) => {
										if (cliField && typeof cliVal === "string") {
											const field = CLI_FIELD_TO_FIELD[cliField];
											if (field && FIELD_META[field]) {
												const value = FIELD_META[field].parse(cliVal);
												if (value !== null) device = { ...device, [field]: value };
											}
										}
										return device;
									},
									{
										mac: macAddress,
										type: "generic",
										name: deviceName || macAddress,
									} as Partial<BluetoothDevice>
								)
						)
						// fallback to empty so we don't lose everything over a single failed call, the filter will pick it up
						.catch(() => ({}))
				);
			})
		)
	).filter(isBluetoothDevice);
