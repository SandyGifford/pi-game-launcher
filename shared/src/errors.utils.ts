import { API_ERROR_META } from "./errors.consts.ts";
import type {
	APIError,
	APIErrorCleanArgs,
	APIErrorData,
	APIErrorMeta,
	APIErrorType,
} from "./errors.types.ts";
import { filterFromArray, typedKeys } from "./utils.ts";

export const getAPIErrorMeta = <TYPE extends APIErrorType>(type: TYPE): APIErrorMeta<TYPE> =>
	API_ERROR_META[type];

export const createCleanAPIError = <TYPE extends APIErrorType>(
	type: TYPE,
	args: APIErrorCleanArgs<TYPE>
): APIError<TYPE> => getAPIErrorMeta(type).createCleanError(args);

export const isAPIErrorType = filterFromArray<APIErrorType>(typedKeys(API_ERROR_META));

export const validateAPIData = <TYPE extends APIErrorType>(
	type: TYPE,
	data: unknown
): data is APIErrorData<TYPE> => {
	const { validateData } = getAPIErrorMeta(type);
	if (!validateData) return data === undefined;
	return validateData(data);
};
