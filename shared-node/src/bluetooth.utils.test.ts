import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Utils from "./utils.ts";

const { launchProcess, spawnChild } = vi.hoisted(() => ({
	launchProcess: vi.fn(),
	spawnChild: vi.fn(),
}));
vi.mock("./utils.ts", async (importOriginal) => ({
	...(await importOriginal<typeof Utils>()),
	launchProcess,
	spawnChild,
}));

import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { connectBluetooth, getBluetoothList } from "./bluetooth.utils.ts";

const fakeBluetoothctl = (reply: string) => {
	const stdin = new PassThrough();
	const child = Object.assign(new EventEmitter(), {
		stdin,
		stdout: new PassThrough(),
		stderr: new PassThrough(),
		kill: vi.fn(),
	});
	const written: string[] = [];
	stdin.on("data", (chunk: Buffer) => {
		written.push(chunk.toString());
		if (chunk.toString().includes("pair ")) setImmediate(() => child.stdout.write(reply));
	});
	spawnChild.mockResolvedValueOnce(child);
	return written;
};

describe("Bluetooth", () => {
	beforeEach(() => {
		launchProcess.mockReset();
	});

	it("pairs an unpaired device, trusts it, and connects", async () => {
		const macAddress = "12:34:56:78:9a:bc";
		launchProcess.mockResolvedValueOnce({ stdout: "Device 12:34:56:78:9a:bc\n" });
		const written = fakeBluetoothctl("[agent] Confirm passkey 1 (yes/no): \nPairing successful\n");

		await connectBluetooth(macAddress);

		expect(written.join("")).toContain(`pair ${macAddress}`);
		expect(written.join("")).toContain("yes\n");
		expect(launchProcess).toHaveBeenNthCalledWith(1, "bluetoothctl", ["info", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(2, "bluetoothctl", ["trust", macAddress]);
		expect(launchProcess).toHaveBeenNthCalledWith(3, "bluetoothctl", ["connect", macAddress]);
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
		launchProcess.mockResolvedValueOnce({ stdout: "Device 12:34:56:78:9a:bc\n" });
		fakeBluetoothctl("Failed to pair: org.bluez.Error.AuthenticationFailed\n");

		await expect(connectBluetooth(macAddress)).rejects.toThrow("Failed to pair");
		expect(launchProcess).toHaveBeenCalledTimes(1);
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
		expect(first.devices).toEqual([
			expect.objectContaining({ name: "Gamepad", type: "input-gaming" }),
		]);
		expect(second.devices).toEqual(first.devices);
		expect(launchProcess.mock.calls.filter(([, args]) => args[0] === "--timeout")).toHaveLength(1);

		finishScan({ stdout: "Discovery started\n" });
		await new Promise((resolve) => setTimeout(resolve, 0));
		await getBluetoothList();
		expect(launchProcess.mock.calls.filter(([, args]) => args[0] === "--timeout")).toHaveLength(2);
	});

	it("includes devices without a reported name", async () => {
		launchProcess.mockImplementation((_command, args: string[]) => {
			if (args[0] === "--timeout") return Promise.resolve({ stdout: "Discovery started\n" });
			if (args[0] === "devices") return Promise.resolve({ stdout: "Device 12:34:56:78:9a:bc\n" });
			return Promise.resolve({ stdout: "Device 12:34:56:78:9a:bc\n\tIcon: generic\n" });
		});

		const result = await getBluetoothList();

		expect(result.devices).toEqual([
			expect.objectContaining({
				mac: "12:34:56:78:9a:bc",
				name: undefined,
				type: "generic",
			}),
		]);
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
				expect(firstRequest.error).toHaveProperty(
					"message",
					expect.stringContaining("Failed to start discovery")
				);
			else expect(firstRequest.error).toHaveProperty("message", "scan failed");

			await getBluetoothList();
			expect(scanCalls).toBe(2);
		}
	);
});
