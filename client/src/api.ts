import {
	awaitTime,
	type BSSID,
	type BluetoothDevice,
	type Launchable,
	type LaunchableID,
	type MacAddress,
	type WifiAccessPoint,
} from "@repo/shared";
import { carryOutLaunchAction } from "./utils/carryOutLaunchAction.util";
import { manageAPIErrors } from "./utils/api.utils";

// launchables

export const launch = manageAPIErrors(async (id: LaunchableID): Promise<void> => {
	const action = await fetch(`/api/launchables/${id}/launch`, { method: "POST" }).then((r) =>
		r.json()
	);
	carryOutLaunchAction(action);
});

export const getLaunchables = manageAPIErrors(async (): Promise<readonly Launchable[]> =>
	fetch("/api/launchables").then((r) => r.json())
);

// system

export const shutdown = manageAPIErrors(async (): Promise<void> => {
	await fetch("/api/system/shutdown", { method: "POST" });
});

export const restart = manageAPIErrors(async (): Promise<void> => {
	await fetch("/api/system/restart", { method: "POST" });
});

// system/update

const waitForServer = manageAPIErrors(async () => {
	// give the server time to go down before polling for it to come back
	await awaitTime(1000);
	for (;;) {
		try {
			if ((await fetch("/api/launchables", { cache: "no-store" })).ok) return;
		} catch {
			// server is still restarting
		}
		await awaitTime(500);
	}
});

export const updateAndReload = manageAPIErrors(async (): Promise<void> => {
	await fetch("/api/system/update", { method: "POST" });
	await waitForServer();
	location.reload();
});

export const needsUpdate = manageAPIErrors(async (): Promise<boolean> =>
	fetch("/api/system/update/needs").then((r) => r.json())
);

// system/wifi

export const getWifiList = manageAPIErrors(async (): Promise<readonly WifiAccessPoint[]> =>
	fetch("/api/system/wifi/list").then((r) => r.json())
);

export const getBluetoothList = manageAPIErrors(async (): Promise<readonly BluetoothDevice[]> =>
	fetch("/api/system/bluetooth/list").then((r) => r.json())
);

export const connectWifi = manageAPIErrors(
	async (bssid: BSSID, password?: string): Promise<void> => {
		const response = await fetch("/api/system/wifi/connect", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ bssid, password }),
		});
		if (!response.ok) throw new Error("Unable to connect to the Wi-Fi network");
	}
);

export const connectBluetooth = manageAPIErrors(async (mac: MacAddress): Promise<void> => {
	const response = await fetch("/api/system/bluetooth/connect", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ mac }),
	});
	if (!response.ok) throw new Error("Unable to connect to the Bluetooth device");
});
