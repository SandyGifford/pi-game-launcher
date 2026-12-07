import express from "express";
import { BluetoothConnectionError, InvalidBluetoothConnectionDetailsError } from "@repo/shared";
import { connectBluetooth, getBluetoothList, isMacAddress } from "@repo/shared-node";

export const bluetoothApi = express();

bluetoothApi.get("/list", async (_req, res) => res.send(await getBluetoothList()));

bluetoothApi.post("/connect", express.json(), async (req, res) => {
	const { mac } = req.body ?? {};
	if (!isMacAddress(mac)) throw new InvalidBluetoothConnectionDetailsError();

	try {
		await connectBluetooth(mac);
	} catch (cause) {
		throw new BluetoothConnectionError({ cause });
	}
	res.sendStatus(204);
});
