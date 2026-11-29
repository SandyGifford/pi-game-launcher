import type { IsUnion } from "type-fest";
import { PRIMITIVE_META } from "./consts.ts";
import type { PrimitiveType, PrimitiveTypeMap } from "./types.ts";

export const parseToPrimitive = <TYPE extends PrimitiveType>(
	value: string,
	primType: TYPE
): PrimitiveTypeMap[TYPE] => PRIMITIVE_META[primType].parse(value);

export const toError = (error: unknown): Error => {
	if (error instanceof Error) return error;
	if (typeof error === "string") return new Error(error);
	if (typeof (error as { message?: unknown } | null | undefined)?.message === "string")
		return new Error((error as { message: string }).message);
	return new Error(`unknown error: ${String(error)}`);
};

export const awaitTime = (ms: number) => new Promise((res) => setTimeout(res, ms));

export const mapToObject = <T, K extends string | number | symbol, V>(
	arr: readonly T[],
	fn: (item: T) => [key: K, value: V] | undefined
): IsUnion<K> extends true ? { readonly [KEY in K]?: V } : { readonly [KEY in K]: V } =>
	arr.reduce(
		(obj, item) => {
			const kvp = fn(item);
			if (!kvp) return obj;
			const [key, value] = kvp;
			return { ...obj, [key]: value };
		},
		{} as { readonly [KEY in K]: V }
	);

export const arrayOfAll =
	<T>() =>
	<const A extends readonly T[]>(
		...values: A &
			(Exclude<T, A[number]> extends never ? unknown : ["Missing", Exclude<T, A[number]>])
	) =>
		values;

export const mapTimes = <T>(count: number, fn: (i: number) => T): readonly T[] =>
	Array.from({ length: count }, (_, i) => fn(i));

export const filterFromArray = <T>(arr: readonly T[]) => {
	const set: ReadonlySet<unknown> = new Set(arr);
	return (item: unknown): item is T => set.has(item);
};

export const typedKeys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
