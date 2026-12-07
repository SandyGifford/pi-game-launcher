import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type * as SharedNode from "@repo/shared-node";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const { getBluetoothList } = vi.hoisted(() => ({ getBluetoothList: vi.fn() }));
vi.mock("@repo/shared-node", async (importOriginal) => ({
	...(await importOriginal<typeof SharedNode>()),
	getBluetoothList,
}));

import { app } from "#src/app.ts";

let server: Server;
let url: string;

beforeAll(async () => {
	server = app.listen(0, "127.0.0.1");
	await once(server, "listening");
	url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/system/bluetooth/list`;
});
afterAll(
	() =>
		new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve()))
		)
);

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
	getBluetoothList.mockResolvedValue(devices);

	const response = await fetch(url);

	expect(response.status).toBe(200);
	expect(await response.json()).toEqual(devices);
	expect(getBluetoothList).toHaveBeenCalledOnce();
});
