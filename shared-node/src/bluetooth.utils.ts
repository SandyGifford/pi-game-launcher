import {
	mapObject,
	mapToObject,
	type BluetoothDevice,
	type BluetoothListInfo,
	type MacAddress,
} from "@repo/shared";
import {
	isBluetoothDevice,
	isBluetoothDeviceType,
	isMacAddress,
	launchProcess,
	spawnChild,
} from "./utils.ts";

const PAIR_TIMEOUT_MS = 30_000;

// One-shot `bluetoothctl pair` registers no agent, so BlueZ rejects the pairing request. An
// interactive session with a default agent is needed, with passkey confirmations auto-accepted.
export const pairBluetooth = async (macAddress: MacAddress): Promise<void> => {
	const child = await spawnChild("bluetoothctl", [], { stdio: ["pipe", "pipe", "pipe"] });

	await new Promise<void>((resolve, reject) => {
		let output = "";
		const finish = (error?: Error) => {
			clearTimeout(timer);
			child.stdin?.end("quit\n");
			child.kill();
			if (error) reject(error);
			else resolve();
		};
		const timer = setTimeout(
			() => finish(new Error(`Timed out pairing with ${macAddress}`)),
			PAIR_TIMEOUT_MS
		);
		const onData = (chunk: string) => {
			output += chunk;
			if (/\[agent\].*\(yes\/no\)/i.test(chunk)) child.stdin?.write("yes\n");
			if (/Pairing successful|AlreadyExists/i.test(output)) finish();
			else if (/Failed to pair/i.test(output))
				finish(new Error(`Failed to pair with ${macAddress}:\n${output.trim()}`));
		};

		child.stdout?.setEncoding("utf8").on("data", onData);
		child.stderr?.setEncoding("utf8").on("data", onData);
		child.once("error", finish);
		child.stdin?.write(`agent on\ndefault-agent\npair ${macAddress}\n`);
	});
};

export const connectBluetooth = async (macAddress: MacAddress): Promise<void> => {
	const { stdout } = await launchProcess("bluetoothctl", ["info", macAddress]);
	const paired = /^\s*Paired:\s*yes\s*$/im.test(stdout);

	if (!paired) await pairBluetooth(macAddress);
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

let scan: Promise<void> | undefined;
let scanError: unknown;

const ensureScanning = () => {
	if (scan) return;

	scan = launchProcess("bluetoothctl", ["--timeout", "15", "scan", "on"])
		.then(({ stdout, stderr }) => {
			if (!/^Discovery started\s*$/m.test(stdout))
				throw new Error(`Bluetooth discovery did not start: ${(stderr || stdout).trim()}`);
			scanError = undefined;
		})
		.catch((e) => {
			scanError = e;
			throw e;
		})
		.finally(() => {
			scan = undefined;
		});
	return scan;
};

export const getBluetoothList = async (): Promise<BluetoothListInfo> => {
	ensureScanning()?.catch(() => {});

	return Promise.all(
		(await launchProcess("bluetoothctl", ["devices"])).stdout.split("\n").map((line) => {
			const [, macAddress, deviceName] =
				line.match(/^Device ((?:[0-9a-f]{2}:){5}[0-9a-f]{2})(?: (.*))?$/i) || [];

			if (!isMacAddress(macAddress)) return;

			return (
				launchProcess("bluetoothctl", ["info", macAddress])
					.then((res) => {
						return {
							...DEFAULT_VALUES,
							mac: macAddress,
							name: deviceName || undefined,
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
						};
					})
					// fallback to empty so we don't lose everything over a single failed call, the filter will pick it up
					.catch(() => ({}))
			);
		})
	).then(async (unfiltered) => {
		const devices = unfiltered.filter(isBluetoothDevice);
		return scanError ? { devices, errorType: "SCAN", error: scanError } : { devices };
	});
};
