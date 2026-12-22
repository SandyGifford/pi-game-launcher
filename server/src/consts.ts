import type { Launchable, LaunchableID } from "@repo/shared";
import { realpath, stat } from "node:fs/promises";
import { resolve } from "node:path";
import type { LaunchableMeta } from "./types.ts";
import { processNewLaunchables } from "./utils.ts";
import { readLaunchables } from "./launchables.config.ts";
import { launchProcessDetached, SHELL_SCRIPTS_DIR } from "@repo/shared-node";

export const LAUNCHABLES: readonly Launchable[] = processNewLaunchables(readLaunchables());

export const LAUNCHABLES_MAP = LAUNCHABLES.reduce(
	(map, launchable) => ({ ...map, [launchable.id]: launchable }),
	{} as { readonly [ID in LaunchableID]: Launchable }
);

export const LAUNCHABLE_META: LaunchableMeta = {
	APP: {
		launch: ({ appPath, launchArguments = [] }) =>
			launchProcessDetached(appPath, launchArguments),
	},
	URL: {
		launch: ({ url }) => ({ action: "redirect", url }),
	},
	SHELL: {
		launch: async ({ scriptPath, launchArguments = [] }) => {
			const absoluteScriptPath = await realpath(resolve(SHELL_SCRIPTS_DIR, scriptPath));

			if (!(await stat(absoluteScriptPath)).isFile())
				throw new Error(`Shell script path is not a file: ${scriptPath}`);

			await launchProcessDetached("sh", [absoluteScriptPath, ...launchArguments]);
		},
	},
};
