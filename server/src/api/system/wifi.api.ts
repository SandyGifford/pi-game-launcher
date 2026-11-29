import express from "express";
import { connectWifi, getWifiList, isBSSID } from "@repo/shared-node";
import { InvalidWifiConnectionDetailsError, WifiConnectionError } from "@repo/shared";

export const wifiApi = express();

wifiApi.get("/list", async (req, res) => res.send(await getWifiList()));

wifiApi.post("/connect", express.json(), async (req, res) => {
	const { bssid, password } = req.body ?? {};
	if (!isBSSID(bssid) || (password !== undefined && typeof password !== "string"))
		throw new InvalidWifiConnectionDetailsError();

	try {
		await connectWifi(bssid, password);
	} catch (cause) {
		throw new WifiConnectionError({ cause });
	}
	res.sendStatus(204);
});
