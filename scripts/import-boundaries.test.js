import { ESLint } from "eslint";
import { expect, test } from "vitest";

test("ESLint rejects traversal through package aliases", async () => {
  const eslint = new ESLint();
  for (const specifier of [
    "#src/../../server/src/app.ts",
    "#hooks/../useInUse.hook.ts",
    "@styles/../../server/src/app.ts",
    "@styles/../example.ts",
    "#src/%2e%2e/server/src/app.ts",
  ]) {
    const [result] = await eslint.lintText(`import "${specifier}";`, { filePath: "client/src/main.tsx" });
    expect(result.messages.some((message) => message.ruleId === "no-restricted-imports"), specifier).toBe(true);
  }
  const [allowed] = await eslint.lintText('import "#hooks/useInUse.hook.ts";', {
    filePath: "client/src/main.tsx",
  });
  expect(allowed.messages).toHaveLength(0);
});

test("ESLint rejects alias traversal in dynamic imports", async () => {
  const eslint = new ESLint();
  for (const specifier of ['"#src/../../server/src/app.ts"', "`@styles/../example.ts`"]) {
    const [result] = await eslint.lintText(`void import(${specifier});`, {
      filePath: "client/src/main.tsx",
    });
    expect(result.messages.some((message) => message.ruleId === "boundaries/no-alias-parent-import")).toBe(true);
  }
});

test("ESLint allows relative paths within a package, but not across packages", async () => {
  const eslint = new ESLint();
  for (const specifier of ["../server/local.ts", "../shared/local.ts", "./../local.ts"]) {
    const [result] = await eslint.lintText(`import "${specifier}";`, { filePath: "client/src/main.tsx" });
    expect(result.messages, specifier).toHaveLength(0);
  }
  for (const statement of [
    'import "../../server/src/app.ts";',
    'export * from "../../shared/src/index.ts";',
    'void import("../../server/src/app.ts");',
  ]) {
    const [result] = await eslint.lintText(statement, { filePath: "client/src/main.tsx" });
    expect(result.messages.some((message) => message.ruleId === "boundaries/no-cross-workspace-import"), statement).toBe(true);
  }
});
