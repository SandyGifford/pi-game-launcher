import { beforeEach, describe, expect, it, vi } from "vitest";

const { launchProcess } = vi.hoisted(() => ({ launchProcess: vi.fn() }));
vi.mock("./utils.ts", () => ({ launchProcess }));

import { connectBluetooth } from "./bluetooth.utils.ts";

describe("Bluetooth", () => {
	beforeEach(() => {
		launchProcess.mockReset();
	});

	it("pairs an unpaired device, trusts it, and connects", async () => {
		const macAddress = "12:34:56:78:9a:bc";
		launchProcess.mockResolvedValueOnce({ stdout: "Device 12:34:56:78:9a:bc\n" });

		await connectBluetooth(macAddress);

		expect(launchProcess).toHaveBeenNthCalledWith(1, "bluetoothctl", ["info", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(2, "bluetoothctl", ["pair", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(3, "bluetoothctl", ["trust", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(4, "bluetoothctl", ["connect", macAddress]);
	});

	it("does not re-pair an already paired device", async () => {
		const macAddress = "12:34:56:78:9a:bc";
		launchProcess.mockResolvedValueOnce({ stdout: "Paired: yes\n" });

		await connectBluetooth(macAddress);

		expect(launchProcess).toHaveBeenNthCalledWith(1, "bluetoothctl", ["info", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(2, "bluetoothctl", ["trust", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(3, "bluetoothctl", ["connect", macAddress]);
	});

	it("propagates pairing failures without trusting or connecting", async () => {
		const macAddress = "12:34:56:78:9a:bc";
		launchProcess
			.mockResolvedValueOnce({ stdout: "Device 12:34:56:78:9a:bc\n" })
			.mockRejectedValueOnce(new Error("pairing failed"));

		await expect(connectBluetooth(macAddress)).rejects.toThrow("pairing failed");
		expect(launchProcess).toHaveBeenCalledTimes(2);
	});
});
