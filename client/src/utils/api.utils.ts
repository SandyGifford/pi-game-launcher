import { createCleanAPIError, isAPIErrorType, NonAPIError, validateAPIData } from "@repo/shared";

export const manageAPIErrors = <FN extends (...args: never[]) => Promise<unknown>>(fn: FN) =>
	(async (...args) => {
		try {
			return await fn(...args);
		} catch (err) {
			if (!err) throw new NonAPIError(err);
			switch (typeof err) {
				case "object":
					if (
						"type" in err &&
						err.type === "ERROR" &&
						"subtype" in err &&
						isAPIErrorType(err.subtype) &&
						"status" in err &&
						typeof err.status === "number" &&
						"message" in err &&
						typeof err.message === "string" &&
						"data" in err &&
						validateAPIData(err.subtype, err.data)
					)
						throw createCleanAPIError(err.subtype, {
							status: err.status,
							data: err.data,
							message: err.message,
						});

					throw new NonAPIError(err);
				default:
					throw new NonAPIError(err);
			}
		}
	}) as FN;
