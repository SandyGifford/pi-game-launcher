import { beforeEach, describe, expect, it, vi } from "vitest";

const { launchProcess } = vi.hoisted(() => ({ launchProcess: vi.fn() }));
vi.mock("./utils.ts", () => ({ launchProcess }));

import { connectWifi, getWifiList, isBSSID } from "./wifi.utils.ts";

describe("Wi-Fi", () => {
	beforeEach(() => {
		launchProcess.mockReset();
	});

	it("connects to the selected BSSID with or without a password", async () => {
		const bssid = "12:34:56:78:9a:bc";
		if (!isBSSID(bssid)) throw new Error("Invalid test BSSID");
		await connectWifi(bssid);
		await connectWifi(bssid, "a password; with spaces");
		expect(launchProcess).toHaveBeenNthCalledWith(1, "nmcli", ["dev", "wifi", "connect", bssid]);
		expect(launchProcess).toHaveBeenNthCalledWith(2, "nmcli", [
			"dev",
			"wifi",
			"connect",
			bssid,
			"password",
			"a password; with spaces",
		]);
	});

	it("propagates connection failures", async () => {
		const bssid = "12:34:56:78:9a:bc";
		if (!isBSSID(bssid)) throw new Error("Invalid test BSSID");
		launchProcess.mockRejectedValue(new Error("connection failed"));
		await expect(connectWifi(bssid, "wrong")).rejects.toThrow("connection failed");
	});

	it("recognizes open networks represented by an empty security field", async () => {
		launchProcess.mockResolvedValue({
			stdout:
				":12\\:34\\:56\\:78\\:9a\\:bd:Open:70:\n:12\\:34\\:56\\:78\\:9a\\:be:Secure:60:WPA2\n",
		});
		const networks = await getWifiList();
		expect(networks.map(({ ssid, security }) => [ssid, security])).toEqual([
			["Open", []],
			["Secure", ["WPA2"]],
		]);
	});
});
