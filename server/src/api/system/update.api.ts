import { loggerForComponent } from "#src/logger.ts";
import express from "express";

const logger = loggerForComponent({ component: "update-api" });

export const updateApi = express();

// eventually this will check for system updates
updateApi.get("/needs", (req, res) => logger.doOrLog("needs", () => res.send(false)));

// eventually this will run system updates
updateApi.post("/", (req, res) => logger.doOrLog("update", () => res.send()));
