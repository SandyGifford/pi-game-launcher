import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { parseLaunchables, readLaunchables } from "./launchables.config.ts";

const entry = { type: "URL", title: "Site", iconPath: "site.png", url: "https://example.com/" };

let directory: string;
const write = (name: string, value: unknown) =>
	writeFileSync(join(directory, name), JSON.stringify(value));

beforeEach(() => (directory = mkdtempSync(join(tmpdir(), "launchables-"))));
afterEach(() => rmSync(directory, { recursive: true }));

it("uses launchables.json in place of the defaults when present", () => {
	write("launchables.defaults.json", [entry]);
	expect(readLaunchables(directory)).toEqual([entry]);

	write("launchables.json", []);
	expect(readLaunchables(directory)).toEqual([]);
});

it("names the file that could not be parsed", () => {
	writeFileSync(join(directory, "launchables.json"), "[");
	expect(() => readLaunchables(directory)).toThrow("Invalid launchables.json");
});

it.each([
	[{}, "expected a list"],
	[[null], "expected an object"],
	[[{ ...entry, type: "OTHER" }], '"type" must be one of'],
	[[{ ...entry, url: undefined }], 'invalid or missing "url"'],
	[[{ ...entry, noframe: true }], "unknown field name: noframe"],
	[[{ ...entry, toString: "x" }], "unknown field name: toString"],
	[[{ ...entry, type: "APP", url: undefined, appPath: "a", launchArguments: "-x" }], "launchArg"],
])("rejects %j", (value, message) => {
	expect(() => parseLaunchables(JSON.stringify(value))).toThrow(message);
});
