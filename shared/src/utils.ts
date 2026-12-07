import type { IsUnion, Simplify, UnionToIntersection } from "type-fest";
import { PRIMITIVE_META } from "./consts.ts";
import type { PrimitiveType, PrimitiveTypeMap } from "#types";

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
	fn: (item: T) => readonly [key: K, value: V] | { readonly [KEY in K]?: V } | undefined
): IsUnion<K> extends true ? { readonly [KEY in K]?: V } : { readonly [KEY in K]: V } =>
	arr.reduce(
		(obj, item) => {
			const kvp = fn(item);
			if (!kvp) return obj;
			if (!Array.isArray(kvp)) return { ...obj, ...kvp };
			const [key, value] = kvp;
			return { ...obj, [key]: value };
		},
		{} as { readonly [KEY in K]: V }
	);

export type MapObjectShape<R> = UnionToIntersection<
	R extends readonly [infer K extends PropertyKey, infer V]
		? { [KEY in K]: V }
		: R extends object
			? R
			: never
>;

export function mapObject<T extends object, R extends readonly [key: keyof T, value: unknown]>(
	obj: T,
	fn: <TK extends keyof T>(item: [key: TK, value: T[TK]]) => R
): Simplify<MapObjectShape<R>>;
export function mapObject<
	T extends object,
	R extends
		readonly [key: PropertyKey, value: unknown] | Partial<Record<PropertyKey, unknown>> | undefined,
>(
	obj: T,
	fn: <TK extends keyof T>(item: [key: TK, value: T[TK]]) => R
): Simplify<
	IsUnion<keyof MapObjectShape<R>> extends true ? Partial<MapObjectShape<R>> : MapObjectShape<R>
>;
export function mapObject<
	T extends object,
	R extends
		readonly [key: PropertyKey, value: unknown] | Partial<Record<PropertyKey, unknown>> | undefined,
>(obj: T, fn: <TK extends keyof T>(item: [key: TK, value: T[TK]]) => R) {
	return mapToObject(typedEntries(obj), fn);
}

export const groupBy = <T, K extends string>(arr: readonly T[], fn: (item: T) => K | undefined) =>
	arr.reduce(
		(map, item) => {
			const key = fn(item);
			if (key !== undefined) map = { ...map, [key]: [...(map[key] || []), item] };
			return map;
		},
		{} as { readonly [KEY in K]?: readonly T[] }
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
export const typedEntries = <T extends object>(obj: T) =>
	Object.entries(obj) as [keyof T, T[keyof T]][];
