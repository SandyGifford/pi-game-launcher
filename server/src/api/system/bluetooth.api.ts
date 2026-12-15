import express from "express";
import { BluetoothConnectionError, InvalidBluetoothConnectionDetailsError } from "@repo/shared";
import { connectBluetooth, getBluetoothList, isMacAddress } from "@repo/shared-node";
import { loggerForComponent } from "#src/logger.ts";

const logger = loggerForComponent({ component: "bluetooth-api" });

export const bluetoothApi = express();

bluetoothApi.get("/list", (_req, res) =>
	logger.doOrLog("list", async () => {
		const { error, errorType, devices } = await getBluetoothList();
		if (error) logger.error({ err: error }, `Bluetooth ${errorType} error`);
		res.send(devices);
	})
);

bluetoothApi.post("/connect", express.json(), (req, res) =>
	logger.doOrLog("connect", async () => {
		const { mac } = req.body ?? {};
		if (!isMacAddress(mac)) throw new InvalidBluetoothConnectionDetailsError();

		try {
			await connectBluetooth(mac);
		} catch (cause) {
			throw new BluetoothConnectionError({ cause });
		}
		res.sendStatus(204);
	})
);
