import {
	InvalidWifiConnectionDetailsError,
	NonAPIError,
	UnknownAPIError,
	WifiConnectionError,
} from "./errors.classes.ts";
import type { APIErrorMeta, APIErrorType } from "./errors.types.ts";
import { APIErrorBase } from "./errors.classes.ts";

export const API_ERROR_REGISTRY = {
	InvalidWifiConnectionDetailsError: InvalidWifiConnectionDetailsError,
	WifiConnectionError: WifiConnectionError,
	UnknownAPIError: UnknownAPIError,
	NonAPIError: NonAPIError,
} satisfies {
	readonly [SUB_TYPE in string]: {
		new (...args: never[]): APIErrorBase<SUB_TYPE, unknown>;
	};
};

export const API_ERROR_META: {
	readonly [TYPE in APIErrorType]: APIErrorMeta<TYPE>;
} = {
	InvalidWifiConnectionDetailsError: {
		createCleanError: () => new InvalidWifiConnectionDetailsError(),
	},
	WifiConnectionError: { createCleanError: () => new WifiConnectionError() },
	UnknownAPIError: {
		createCleanError: ({ data }) => new UnknownAPIError(data),
		validateData: (data) => data instanceof APIErrorBase,
	},
	NonAPIError: {
		createCleanError: ({ data }) => new NonAPIError(data),
		validateData: (data): data is unknown => true,
	},
};
