import { typedEntries, typedKeys, type LaunchableType } from "@repo/shared";
import { isLaunchableType, ROOT_DIR } from "@repo/shared-node";
import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import type { NewLaunchable } from "./types.ts";

type Validator<T> = (value: unknown) => value is T;

const isString: Validator<string> = (value) => typeof value === "string";
const isOptionalBoolean: Validator<boolean | undefined> = (value) =>
	value === undefined || typeof value === "boolean";
const isOptionalStringArray: Validator<readonly string[] | undefined> = (value) =>
	value === undefined || (Array.isArray(value) && value.every((v) => typeof v === "string"));

type FieldValidators = {
	readonly [TYPE in LaunchableType]: {
		readonly [
			FIELD in keyof Omit<Extract<NewLaunchable, { readonly type: TYPE }>, "type">
		]-?: Validator<Extract<NewLaunchable, { readonly type: TYPE }>[FIELD]>;
	};
};

const base = { title: isString, iconPath: isString };

const FIELDS: FieldValidators = {
	APP: {
		...base,
		appPath: isString,
		launchArguments: isOptionalStringArray,
	},
	SHELL: {
		...base,
		scriptPath: isString,
		launchArguments: isOptionalStringArray,
	},
	URL: {
		...base,
		url: isString,
		noFrame: isOptionalBoolean,
	},
};

const isValidFieldName = <TYPE extends LaunchableType>(
	type: TYPE,
	fieldName: unknown
): fieldName is keyof Extract<NewLaunchable, { readonly type: TYPE }> =>
	typeof fieldName === "string" && (fieldName === "type" || Object.hasOwn(FIELDS[type], fieldName));

export const parseLaunchables = (json: string): readonly NewLaunchable[] => {
	const list: unknown = JSON.parse(json);
	if (!Array.isArray(list)) throw new Error("expected a list of launchables");

	return list.map((item: unknown, index) => {
		const fail = (message: string): never => {
			throw new Error(`launchable at index ${index}: ${message}`);
		};

		if (typeof item !== "object" || !item || Array.isArray(item)) return fail("expected an object");

		const entry = item as { readonly [KEY in string]: unknown };
		const type = entry["type"];

		if (!isLaunchableType(type))
			return fail(`"type" must be one of ${Object.keys(FIELDS).join(", ")}`);

		const validators = FIELDS[type];

		typedKeys(entry).forEach(
			(fieldName) => !isValidFieldName(type, fieldName) && fail(`unknown field name: ${fieldName}`)
		);

		typedEntries(validators).forEach(
			([key, isValid]) => !isValid(entry[key]) && fail(`invalid or missing "${key}"`)
		);

		return entry as NewLaunchable;
	});
};

export const readLaunchables = (directory: string = ROOT_DIR): readonly NewLaunchable[] => {
	const override = resolve(directory, "launchables.json");
	const path = existsSync(override) ? override : resolve(directory, "launchables.defaults.json");

	try {
		return parseLaunchables(readFileSync(path, "utf8"));
	} catch (error) {
		throw new Error(`Invalid ${basename(path)}`, { cause: error });
	}
};
