# Bundled fonts

The app uses `next/font/local` so production builds do not fetch Google Fonts.
Both variable fonts include Latin characters, including Spanish accents.

- `inter-variable.ttf`: Inter, weight 100–900, optical size variable axis.
  Source: https://github.com/google/fonts/tree/main/ofl/inter
  License: `inter-license.txt` (SIL Open Font License 1.1).
- `sora-variable.ttf`: Sora, weight 100–800.
  Source: https://github.com/google/fonts/tree/main/ofl/sora
  License: `sora-license.txt` (SIL Open Font License 1.1).

Keep the font files and their licenses together when updating them. The root
layout preserves the `--font-sans` and `--font-display` CSS variables.
