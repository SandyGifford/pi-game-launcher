import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Utils from "./utils.ts";

const { launchProcess } = vi.hoisted(() => ({ launchProcess: vi.fn() }));
vi.mock("./utils.ts", async (importOriginal) => ({
	...(await importOriginal<typeof Utils>()),
	launchProcess,
}));

import { connectBluetooth, getBluetoothList } from "./bluetooth.utils.ts";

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

	it("returns devices without waiting for a shared scan, then starts another after it finishes", async () => {
		let finishScan!: (value: { stdout: string }) => void;
		const scanResult = new Promise((resolve) => (finishScan = resolve));
		launchProcess.mockImplementation((_command, args: string[]) => {
			if (args[0] === "--timeout") return scanResult;
			if (args[0] === "devices")
				return Promise.resolve({ stdout: "Device 12:34:56:78:9a:bc Gamepad\n" });
			return Promise.resolve({ stdout: "Device 12:34:56:78:9a:bc\n\tIcon: input-gaming\n" });
		});
		const firstRequest = getBluetoothList();
		const secondRequest = getBluetoothList();
		const [first, second] = await Promise.all([firstRequest, secondRequest]);
		expect(first.devices).toEqual([expect.objectContaining({ name: "Gamepad", type: "input-gaming" })]);
		expect(second.devices).toEqual(first.devices);
		expect(launchProcess.mock.calls.filter(([, args]) => args[0] === "--timeout")).toHaveLength(1);

		finishScan({ stdout: "Discovery started\n" });
		await new Promise((resolve) => setTimeout(resolve, 0));
		await getBluetoothList();
		expect(launchProcess.mock.calls.filter(([, args]) => args[0] === "--timeout")).toHaveLength(2);
	});

	it.each(["process failure", "discovery failure"])(
		"reports a %s and retries on a later list request",
		async (failure) => {
			let scanCalls = 0;
			launchProcess.mockImplementation((_command, args: string[]) => {
				if (args[0] !== "--timeout") return Promise.resolve({ stdout: "" });
				scanCalls++;
				if (scanCalls > 1) return Promise.resolve({ stdout: "Discovery started\n" });
				if (failure === "process failure") return Promise.reject(new Error("scan failed"));
				return Promise.resolve({ stdout: "Failed to start discovery\n" });
			});
			const firstRequest = await getBluetoothList();
			expect(firstRequest.devices).toEqual([]);
			expect(firstRequest.errorType).toBe("SCAN");
			expect(firstRequest.error).toBeInstanceOf(Error);
			if (failure === "discovery failure")
				expect(firstRequest.error).toHaveProperty("message", expect.stringContaining("Failed to start discovery"));
			else expect(firstRequest.error).toHaveProperty("message", "scan failed");

			await getBluetoothList();
			expect(scanCalls).toBe(2);
		}
	);
});
