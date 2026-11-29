import type { Simplify } from "type-fest";
import type { API_ERROR_REGISTRY } from "./errors.consts.ts";

export type APIErrorAdditions<SUB_TYPE extends string, DATA> = {
	readonly subtype: SUB_TYPE;
	readonly status: number;
} & (DATA extends void
	? { readonly data?: never }
	: {
			readonly data: DATA;
		});

export type APIErrorType = keyof typeof API_ERROR_REGISTRY;
export type APIError<TYPE extends APIErrorType = APIErrorType> = Simplify<
	InstanceType<(typeof API_ERROR_REGISTRY)[TYPE]>
>;
export type APIErrorData<TYPE extends APIErrorType = APIErrorType> = APIError<TYPE>["data"];

export type APIErrorCleanArgs<TYPE extends APIErrorType> = {
	readonly message: string;
	readonly status: number;
} & (APIErrorData<TYPE> extends void
	? {
			readonly data?: never;
		}
	: { readonly data: APIErrorData<TYPE> });

export type APIErrorMeta<TYPE extends APIErrorType> = {
	readonly createCleanError: (args: APIErrorCleanArgs<TYPE>) => APIError<TYPE>;
} & (APIErrorData<TYPE> extends void
	? {
			readonly validateData?: never;
		}
	: {
			readonly validateData: (data: unknown) => data is APIErrorData<TYPE>;
		});
