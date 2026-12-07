import { afterEach, expect, it, vi } from "vitest";
import { connectBluetooth } from "./api";

afterEach(() => vi.unstubAllGlobals());

it("sends a Bluetooth connection request", async () => {
	const fetch = vi.fn().mockResolvedValue({ ok: true });
	vi.stubGlobal("fetch", fetch);

	await connectBluetooth("12:34:56:78:9a:bc");

	expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/system/bluetooth/connect", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ mac: "12:34:56:78:9a:bc" }),
	});
});

it("rejects when the Bluetooth connection request fails", async () => {
	vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

	await expect(connectBluetooth("12:34:56:78:9a:bc")).rejects.toThrow();
});
