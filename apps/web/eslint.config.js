import nextjs from "@core/config/eslint/nextjs";

/**
 * Button sizes come from the `size` prop only (see `.claude/context/PATTERNS.md`,
 * "Botones"). A height or width written in `className` is how the same row action
 * ended up at four different sizes, so lint rejects it.
 */
const buttonSizeRule = {
  selector:
    "JSXOpeningElement[name.name='Button'] > JSXAttribute[name.name='className'] Literal[value=/(^|\\s)(h|w|size|min-h|min-w)-(\\d|\\[)/]",
  message:
    "Tamaño de botón en className: usá la prop size (default, sm, icon-sm). Ver PATTERNS.md, Botones.",
};

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...nextjs,
  {
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": ["error", buttonSizeRule],
    },
  },
];
