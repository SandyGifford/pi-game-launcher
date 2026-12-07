import express from "express";
import { getBluetoothList } from "@repo/shared-node";

export const bluetoothApi = express();

bluetoothApi.get("/list", async (_req, res) => res.send(await getBluetoothList()));
