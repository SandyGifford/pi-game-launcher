import { CLIENT_DIST_DIR, STATIC_DIR } from "@repo/shared-node";
import { APIErrorBase } from "@repo/shared";
import express from "express";
import { api } from "#api/index.ts";
import { pinoHttp } from "pino-http";
import { pl } from "./logger.ts";

export const app = express();
app.use(
	pinoHttp({
		logger: pl,
		redact: {
			paths: [
				"req.headers.authorization",
				"req.headers.cookie",
				'req.headers["proxy-authorization"]',
				"req.headers.x-api-key",
			],
			censor: "[Redacted]",
		},
	})
);

app.use("/api", api);

// icons and other static assets, then the built client (see client/vite.config.ts)
app.use(express.static(STATIC_DIR));
app.use(express.static(CLIENT_DIST_DIR));

// default error handler; must be registered last and keep all four parameters
app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
	if (res.headersSent) {
		next(err);
		return;
	}
	if (err instanceof APIErrorBase)
		res
			.status(err.status)
			.send({ type: "ERROR", message: err.message, subtype: err.subtype, data: err.data });
	else res.status(500).send();
});
