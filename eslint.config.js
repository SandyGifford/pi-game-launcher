import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const ALIAS_PARENT_TRAVERSAL = /^(?:#[^/]*|@styles)(?:\/[^/]*)*\/(?:\.|%2e){2}(?:\/|$)/i;

const staticImportValue = (source) => {
  if (source?.type === "Literal") return source.value;
  if (source?.type === "TemplateLiteral" && source.expressions.length === 0)
    return source.quasis[0].value.cooked;
};

const restrict = (names, message) => ({
  "boundaries/no-alias-parent-import": "error",
  "boundaries/no-cross-workspace-import": "error",
  "no-restricted-imports": [
    "error",
    {
      paths: names.map((name) => ({ name, message })),
      patterns: [
        {
          regex: ALIAS_PARENT_TRAVERSAL.source,
          message: "Do not use parent traversal in package-local aliases.",
        },
        ...names.map((name) => ({ group: [`${name}/*`], message })),
      ],
    },
  ],
});

export default [
  {
    ignores: ["**/node_modules", "**/dist", "**/coverage"],
  },

  {
    plugins: {
      imports: {
        rules: {
          "scss-last": {
            meta: {
              type: "layout",
              docs: { description: "Require SCSS imports to appear after other imports." },
              schema: [],
              messages: { scssLast: "SCSS imports must appear after all other imports." },
            },
            create(context) {
              let scssImportSeen = false;
              return {
                ImportDeclaration(node) {
                  const source = node.source.value;
                  if (typeof source !== "string") return;
                  if (/\.scss(?:[?#].*)?$/i.test(source)) {
                    scssImportSeen = true;
                  } else if (scssImportSeen) {
                    context.report({ node, messageId: "scssLast" });
                  }
                },
              };
            },
          },
        },
      },
      boundaries: {
        rules: {
          "no-cross-workspace-import": {
            meta: {
              type: "problem",
              messages: { boundary: "Do not import across workspace boundaries; use @repo/ specifiers." },
              schema: [],
            },
            create(context) {
              const filename = context.filename;
              const workspace = path.relative(ROOT, filename).split(path.sep)[0];
              const workspaceRoot = path.join(ROOT, workspace);
              const check = (source) => {
                const value = staticImportValue(source);
                if (typeof value !== "string" || (!value.startsWith("./") && !value.startsWith("../")))
                  return;
                const target = path.resolve(path.dirname(filename), value);
                const relative = path.relative(workspaceRoot, target);
                if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
                  context.report({ node: source, messageId: "boundary" });
              };
              return {
                ImportDeclaration: (node) => check(node.source),
                ExportNamedDeclaration: (node) => check(node.source),
                ExportAllDeclaration: (node) => check(node.source),
                ImportExpression: (node) => check(node.source),
              };
            },
          },
          "no-alias-parent-import": {
            meta: {
              type: "problem",
              messages: { traversal: "Do not use parent traversal in package-local aliases." },
              schema: [],
            },
            create(context) {
              return {
                ImportExpression(node) {
                  const source = node.source;
                  const value = staticImportValue(source);
                  if (typeof value === "string" && ALIAS_PARENT_TRAVERSAL.test(value))
                    context.report({ node: source, messageId: "traversal" });
                },
              };
            },
          },
        },
      },
    },
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
      },
    },
    rules: {
      "imports/scss-last": "error",
      "linebreak-style": ["error", "unix"],
      quotes: ["error", "double", { avoidEscape: true }],
      semi: ["error", "always"],
      "no-unused-vars": "off", // Handled by TypeScript
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: ["error", "always"],
      "no-nested-ternary": "warn",
      "no-console": "error",
    },
  },

  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: true,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "none",
          varsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },

  // Dependency direction: client -> shared; server -> shared/shared-node; shared-node -> shared; startup -> shared/shared-node; shared -> nothing
  {
    files: ["client/**/*.{js,jsx,ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    settings: {
      "react-hooks": {
        additionalEffectHooks: "(usePromise|useWindowHandler|useElementHandler|useKeysDown)",
      },
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      ...restrict(
        ["@repo/server", "@repo/startup", "@repo/shared-node"],
        "The client may depend only on @repo/shared, not @repo/server, @repo/startup, or @repo/shared-node."
      ),
    },
  },
  {
    files: ["server/**/*.{js,jsx,ts,tsx}"],
    rules: restrict(
      ["@repo/client", "@repo/startup"],
      "The server may depend on @repo/shared and @repo/shared-node, not @repo/client or @repo/startup."
    ),
  },
  {
    files: ["shared/**/*.{js,jsx,ts,tsx}"],
    rules: restrict(
      ["@repo/client", "@repo/server", "@repo/startup", "@repo/shared-node"],
      "The shared package must not depend on other workspace packages."
    ),
  },
  {
    files: ["shared-node/**/*.{js,jsx,ts,tsx}"],
    rules: restrict(
      ["@repo/client", "@repo/server", "@repo/startup"],
      "The shared-node package may depend on @repo/shared, not @repo/client, @repo/server, or @repo/startup."
    ),
  },
  {
    files: ["startup/**/*.{js,jsx,ts,tsx}"],
    rules: restrict(
      ["@repo/client", "@repo/server"],
      "The startup package may depend on @repo/shared and @repo/shared-node, not @repo/client or @repo/server."
    ),
  },

  {
    files: ["server/**/*.{js,ts}", "startup/**/*.{js,ts}"],
    rules: { "no-console": "off" },
  },

  {
    files: ["client/plopfile.mjs"],
    languageOptions: { globals: { process: "readonly" } },
  },
];
