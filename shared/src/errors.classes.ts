import type { APIErrorAdditions } from "./errors.types.ts";

export abstract class APIErrorBase<SUB_TYPE extends string, DATA = void> extends Error {
	public readonly subtype: SUB_TYPE;
	public readonly status: number;
	public readonly data: DATA;

	constructor(
		message: string,
		additions: APIErrorAdditions<SUB_TYPE, DATA>,
		options?: ErrorOptions
	) {
		super(message, options);
		this.subtype = additions.subtype;
		this.status = additions.status;
		this.data = additions.data as DATA;
	}
}

export class UnknownAPIError extends APIErrorBase<"UnknownAPIError", APIErrorBase<string>> {
	constructor(error: APIErrorBase<string>) {
		super("Received an unregistered API error", {
			subtype: "UnknownAPIError",
			status: -1,
			data: error,
		});
	}
}

export class NonAPIError extends APIErrorBase<"NonAPIError", unknown> {
	constructor(error: unknown) {
		super("Received a non-API error", {
			subtype: "NonAPIError",
			status: -1,
			data: error,
		});
	}
}

export class InvalidWifiConnectionDetailsError extends APIErrorBase<"InvalidWifiConnectionDetailsError"> {
	constructor(options?: ErrorOptions) {
		super(
			"Invalid Wi-Fi connection details",
			{ subtype: "InvalidWifiConnectionDetailsError", status: 400 },
			options
		);
	}
}

export class WifiConnectionError extends APIErrorBase<"WifiConnectionError"> {
	constructor(options?: ErrorOptions) {
		super(
			"Unable to connect to the Wi-Fi network",
			{ subtype: "WifiConnectionError", status: 500 },
			options
		);
	}
}

export class InvalidBluetoothConnectionDetailsError extends APIErrorBase<"InvalidBluetoothConnectionDetailsError"> {
	constructor(options?: ErrorOptions) {
		super(
			"Invalid Bluetooth connection details",
			{ subtype: "InvalidBluetoothConnectionDetailsError", status: 400 },
			options
		);
	}
}

export class BluetoothConnectionError extends APIErrorBase<"BluetoothConnectionError"> {
	constructor(options?: ErrorOptions) {
		super(
			"Unable to connect to the Bluetooth device",
			{ subtype: "BluetoothConnectionError", status: 500 },
			options
		);
	}
}
