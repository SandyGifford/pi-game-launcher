import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type * as SharedNode from "@repo/shared-node";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

const { connectBluetooth, getBluetoothList } = vi.hoisted(() => ({
	connectBluetooth: vi.fn(),
	getBluetoothList: vi.fn(),
}));
vi.mock("@repo/shared-node", async (importOriginal) => ({
	...(await importOriginal<typeof SharedNode>()),
	connectBluetooth,
	getBluetoothList,
}));

import { app } from "#src/app.ts";

let server: Server;
let url: string;

beforeAll(async () => {
	server = app.listen(0, "127.0.0.1");
	await once(server, "listening");
	url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/system/bluetooth`;
});
afterAll(
	() =>
		new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve()))
		)
);
beforeEach(() => {
	connectBluetooth.mockReset();
	getBluetoothList.mockReset();
});

it("returns the discovered Bluetooth devices", async () => {
	const devices = [
		{
			name: "Gamepad",
			type: "input-gaming",
			mac: "00:11:22:33:44:55",
			paired: true,
			connected: false,
		},
	];
	getBluetoothList.mockResolvedValue({ devices });

	const response = await fetch(`${url}/list`);

	expect(response.status).toBe(200);
	expect(await response.json()).toEqual(devices);
	expect(getBluetoothList).toHaveBeenCalledOnce();
});

const post = (body: object) =>
	fetch(`${url}/connect`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

it("connects a valid Bluetooth device", async () => {
	const mac = "12:34:56:78:9a:bc";
	expect((await post({ mac })).status).toBe(204);
	expect(connectBluetooth).toHaveBeenCalledExactlyOnceWith(mac);
});

it("rejects invalid addresses without attempting to connect", async () => {
	for (const body of [{}, { mac: "--help" }, { mac: 123 }]) {
		const response = await post(body);
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({
			type: "ERROR",
			message: "Invalid Bluetooth connection details",
			subtype: "InvalidBluetoothConnectionDetailsError",
		});
	}
	expect(connectBluetooth).not.toHaveBeenCalled();
});

it("reports connection failures", async () => {
	connectBluetooth.mockRejectedValue(new Error("failure"));
	const response = await post({ mac: "12:34:56:78:9a:bc" });
	expect(response.status).toBe(500);
	expect(await response.json()).toEqual({
		type: "ERROR",
		message: "Unable to connect to the Bluetooth device",
		subtype: "BluetoothConnectionError",
	});
});
