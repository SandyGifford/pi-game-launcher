import { describe, expect, it } from "vitest";
import { isBluetoothDeviceType, launchProcess } from "./utils.ts";

describe("isBluetoothDeviceType", () => {
	it("recognizes BlueZ audio icons and rejects unrelated freedesktop icons", () => {
		expect(isBluetoothDeviceType("audio-headphones")).toBe(true);
		expect(isBluetoothDeviceType("audio-headset")).toBe(true);
		expect(isBluetoothDeviceType("unknown")).toBe(true);
		expect(isBluetoothDeviceType("drive-harddisk")).toBe(false);
	});
});

describe("launchProcess", () => {
	it("returns output from a successful command", async () => {
		const result = await launchProcess(process.execPath, [
			"-e",
			"process.stdout.write(\"complete\")",
		]);

		expect(result).toEqual({ stdout: "complete", stderr: "", code: 0 });
	});

	it("rejects when a command exits unsuccessfully", async () => {
		await expect(
			launchProcess(process.execPath, [
				"-e",
				"process.stderr.write(\"failed\"); process.exit(7)",
			])
		).rejects.toThrow(/failed with exit code 7:\nfailed/);
	});

	it("terminates a command when its timeout expires", async () => {
		await expect(
			launchProcess(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
				signal: AbortSignal.timeout(100),
			})
		).rejects.toThrow();
	});
});
