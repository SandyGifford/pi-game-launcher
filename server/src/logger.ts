import pino, { type Bindings } from "pino";
import pinoPretty from "pino-pretty";
import { isPromise } from "util/types";

export type DoOrLogOptions = {
	readonly startMessage?: string;
	readonly endMessage?: string;
	readonly errorMessage?: string | ((error: unknown) => string);
	readonly errorName?: string;
	readonly transform?: (error: unknown) => unknown;
	readonly logTransformed?: boolean;
};
export type DoOrLog = {
	<T>(name: string, fn: () => Promise<T>, options?: DoOrLogOptions): Promise<T>;
	<T>(name: string, fn: () => T, options?: DoOrLogOptions): T;
};

export type Logger = pino.Logger & {
	readonly doOrLog: DoOrLog;
};

export const pl = pino(
	process.env.NODE_ENV === "development" ? { level: "error" } : {},
	process.env.NODE_ENV === "development" ? pinoPretty({ colorize: true }) : undefined
);

export const loggerForComponent = (bindings: Bindings & { readonly component: string }): Logger => {
	const logger = pl.child(bindings);
	const doOrLog: DoOrLog = (name, fn, options = {}) => {
		const {
			transform = (e) => e,
			logTransformed = false,
			startMessage = `Starting "${name}"`,
			endMessage = `Ending "${name}"`,
			errorMessage = `Error in "${name}"`,
			errorName,
		} = options;

		function handleError(error: unknown): never {
			const t = transform(error);
			const msg = typeof errorMessage === "function" ? errorMessage(error) : errorMessage;
			logger.error({ doOrLogName: name, err: logTransformed ? t : error, errorName }, msg);
			throw t;
		}

		try {
			if (startMessage) logger.info({ doOrLogName: name }, startMessage);
			const res = fn();
			if (isPromise(res))
				return res
					.then((r) => {
						if (endMessage) logger.info({ doOrLogName: name }, endMessage);
						return r;
					})
					.catch(handleError);

			if (endMessage) logger.info({ doOrLogName: name }, endMessage);
			return res;
		} catch (e) {
			handleError(e);
		}
	};

	return Object.assign(logger, { doOrLog });
};
