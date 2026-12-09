import { loggerForComponent } from "#src/logger.ts";
import { InvalidWifiConnectionDetailsError, WifiConnectionError } from "@repo/shared";
import { connectWifi, getWifiList, isBSSID } from "@repo/shared-node";
import express from "express";

const logger = loggerForComponent({ component: "wifi-api" });

export const wifiApi = express();

wifiApi.get("/list", (req, res) =>
	logger.doOrLog("list", async () => res.send(await getWifiList()))
);

wifiApi.post("/connect", express.json(), (req, res) =>
	logger.doOrLog("connect", async () => {
		const { bssid, password } = req.body ?? {};
		if (!isBSSID(bssid) || (password !== undefined && typeof password !== "string"))
			throw new InvalidWifiConnectionDetailsError();

		try {
			await connectWifi(bssid, password);
		} catch (cause) {
			throw new WifiConnectionError({ cause });
		}
		res.sendStatus(204);
	})
);
