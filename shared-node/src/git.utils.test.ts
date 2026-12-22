import { beforeEach, describe, expect, it, vi } from "vitest";

const { launchProcess } = vi.hoisted(() => ({ launchProcess: vi.fn() }));
vi.mock("./utils.ts", () => ({ launchProcess }));

import { gitFetch, gitIsBehind, gitPull } from "./git.utils.ts";

it("bounds network operations during fetch and pull", async () => {
	launchProcess.mockReset().mockResolvedValue({ stdout: "", stderr: "", code: 0 });

	await gitFetch();
	await gitPull();

	expect(launchProcess).toHaveBeenCalledTimes(3);
	for (const [command, args, options] of launchProcess.mock.calls) {
		expect(command).toBe("git");
		expect(["fetch", "pull"]).toContain(args[0]);
		expect(options.signal).toBeInstanceOf(AbortSignal);
	}
});

describe("gitIsBehind", () => {
	beforeEach(() => launchProcess.mockReset());

	it("recognizes multi-digit behind counts", async () => {
		launchProcess
			.mockResolvedValueOnce({ stdout: "", stderr: "", code: 0 })
			.mockResolvedValueOnce({
				stdout: "## main...origin/main [behind 10]\n",
				stderr: "",
				code: 0,
			});

		await expect(gitIsBehind()).resolves.toBe(true);
	});
});
