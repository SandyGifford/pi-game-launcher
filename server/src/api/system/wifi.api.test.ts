import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type * as SharedNode from "@repo/shared-node";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

const { connectWifi } = vi.hoisted(() => ({ connectWifi: vi.fn() }));
vi.mock("@repo/shared-node", async (importOriginal) => ({
	...(await importOriginal<typeof SharedNode>()),
	connectWifi,
}));

import { app } from "../../app.ts";

let server: Server;
let url: string;

beforeAll(async () => {
	server = app.listen(0, "127.0.0.1");
	await once(server, "listening");
	url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/system/wifi/connect`;
});
afterAll(
	() =>
		new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve()))
		)
);
beforeEach(() => {
	connectWifi.mockReset();
});

const post = (body: object) =>
	fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

it("connects valid open and secured requests", async () => {
	const bssid = "12:34:56:78:9a:bc";
	expect((await post({ bssid })).status).toBe(204);
	expect((await post({ bssid, password: "secret" })).status).toBe(204);
	expect(connectWifi).toHaveBeenNthCalledWith(1, bssid, undefined);
	expect(connectWifi).toHaveBeenNthCalledWith(2, bssid, "secret");
});

it("rejects invalid requests and reports connection failures", async () => {
	const invalidResponse = await post({ bssid: "--help" });
	expect(invalidResponse.status).toBe(400);
	expect(await invalidResponse.json()).toEqual({
		type: "ERROR",
		message: "Invalid Wi-Fi connection details",
		subtype: "InvalidWifiConnectionDetailsError",
	});
	expect((await post({ bssid: "12:34:56:78:9a:bc", password: 1 })).status).toBe(400);
	expect(connectWifi).not.toHaveBeenCalled();
	connectWifi.mockRejectedValue(new Error("failure"));
	const response = await post({ bssid: "12:34:56:78:9a:bc" });
	expect(response.status).toBe(500);
	expect(await response.json()).toEqual({
		type: "ERROR",
		message: "Unable to connect to the Wi-Fi network",
		subtype: "WifiConnectionError",
	});
});
