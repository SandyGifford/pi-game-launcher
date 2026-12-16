export {};

declare global {
	interface ArrayConstructor {
		isArray(arg: unknown): arg is readonly unknown[];
	}
}

declare module "@mantine/core" {
	export interface MantineThemeColorsOverride {
		colors: Record<
			| "dark"
			| "gray"
			| "red"
			| "pink"
			| "grape"
			| "violet"
			| "indigo"
			| "blue"
			| "cyan"
			| "green"
			| "lime"
			| "yellow"
			| "orange"
			| "teal"
			| "surface"
			| "pop"
			| "control"
			| "error"
			| (string & {}),
			MantineColorsTuple
		>;
	}
}
