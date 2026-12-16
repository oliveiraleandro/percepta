# Percepta

**Generate palettes and evaluate how distinct their colors are.**

[Português](README.md) · English

Percepta generates chart palettes from a single color. Compare colors using **ΔE (CIEDE2000)** and explore simulations of protanopia, deuteranopia, and tritanopia.

The app uses HTML, CSS, and TypeScript. Bun serves the app during development and builds JavaScript for the browser. The interface is in English and displays “Percepta”. Vision modes pair common and technical names: “Red-blind (protanopia)”, “Green-blind (deuteranopia)”, and “Blue-blind (tritanopia)”.

## Getting started

Install [Bun](https://bun.sh/) **1.4.5 or later** and check it with `bun --version`. Node.js and Python are not required.

1. Clone the repository (replace `REPOSITORY_URL`) and enter its directory:

   ```sh
   git clone REPOSITORY_URL percepta
   cd percepta
   ```

2. Install development dependencies and start the app:

   ```sh
   bun install
   bun run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000). Keep the terminal running; press `Ctrl+C` to stop the server. If port 3000 is occupied, stop the other process or run `bun --port 3001 ./paletas/index.html`.

Use the development server instead of opening the source HTML directly: the browser needs the JavaScript generated from TypeScript.

## Development and build

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the development server on port 3000. |
| `bun run typecheck` | Check TypeScript types without generating files. |
| `bun test` | Run color calculation and palette tests. |
| `bun run build` | Check types and build the static app in `dist/`. |

For publication, serve the contents of `dist/` through any static hosting service. Production files do not require Bun on the server. Commit `bun.lock` when dependencies change; use `bun install --frozen-lockfile` for reproducible installs in CI. Generated files and `node_modules/` are ignored by Git.

## Publishing to GitHub Pages

The [Deploy to GitHub Pages](.github/workflows/deploy.yml) workflow installs the Bun version defined in `package.json`, installs dependencies using the lockfile, runs tests and the build, and publishes only `dist/`.

1. In the repository, open **Settings → Pages → Build and deployment** and select **GitHub Actions** under **Source**.
2. Push the workflow to the `main` branch. Each push to that branch starts a deployment; you can also use **Actions → Deploy to GitHub Pages → Run workflow** on the `main` branch.
3. Wait for the `build` and `deploy` jobs to finish. The published URL appears in the run's `github-pages` environment.

Default URL after the first deployment: [oliveiraleandro.github.io/percepta/](https://oliveiraleandro.github.io/percepta/). There is no need to commit `dist/` or configure a personal token: the workflow uses GitHub Actions permissions.

## How to use it

1. Choose a color with the picker or enter its HEX code, such as `#3366CC`.
2. Click any swatch to edit it. The triangle marks the starting color.
3. Select a vision mode beside or below any palette heading. It applies to all five palettes.
4. Read the ΔE between consecutive swatches on the ruler. Small screens show the numbers of each pair, including across row breaks.
5. Select a chart to replace it in the same position across all five palettes.

Each palette contains **up to 12 colors**. Duplicate colors are removed after conversion to HEX. If only one color remains, there are no pairs to compare.

| Palette | How it is generated |
| --- | --- |
| Monochromatic | Keeps hue and saturation constant while varying HSL lightness. |
| Complementary | Moves through hues from the starting color to its complement, keeping HSL saturation and lightness constant. |
| Color Wheel | Moves around the color wheel in 30° steps, keeping HSL saturation and lightness constant. |
| Triadic | Combines three hues 120° apart with four lightness levels each. The groups coincide for grays. |
| Adaptive | Starts with the chosen color. Each step selects the candidate with the largest minimum ΔE from previous colors across all four vision modes. The palette contains 12 colors. |

Color Wheel (formerly “Sequential”) cycles through hues without implying a ranking.

## Export palettes

Open **Export palettes** in the header and click a format to download all five palettes together. CSS, JSON and CSV preserve swatch order. SVG and PNG include the color blocks and their HEX codes.

For **Power BI**, unzip the download and import the JSON file for your chosen palette as a report theme. The separate JSON download contains all five palettes in Percepta’s format.

For **Tableau Desktop**, unzip the download. In 2025.3 and later, create a categorical palette under **Format → Workbook → Color Palettes** and paste one palette TXT at a time into **Paste Swatches**. In 2025.2 and earlier, follow the included guide to merge the TPS template blocks into your existing `Preferences.tps` while preserving other preferences.

When a simulation is active, the preview and files use the swatch background colors. Uncheck **Use simulated colors** to export the HEX labels, including manual edits. This choice lasts until you close the dialog.

## Understanding the results

**ΔE** estimates the perceived difference between two colors. Lower values indicate closer colors; higher values indicate a larger difference within the model. It is not a percentage, a contrast ratio, or an accessibility score.

Percepta simulates vision using the maximum-severity matrices of the Machado (2009) model, converts the displayed colors to CIELAB and calculates CIEDE2000 between neighbors. A 12-color palette has 11 measurements. Nonadjacent colors may look similar without this showing up on the ruler.

Percepta does not automatically correct similar color pairs. Calculation accuracy and interface accessibility have not been exhaustively validated.

## Repository structure

| File | Responsibility |
| --- | --- |
| [`paletas/index.html`](paletas/index.html) | App interface. |
| [`paletas/base.css`](paletas/base.css) | Fonts, themes, base styles and radio groups. |
| [`paletas/paletas.css`](paletas/paletas.css) | Page layout, color controls, swatches and evaluation. |
| [`paletas/seletor-graficos.css`](paletas/seletor-graficos.css) | Chart previews and chart selection dialog. |
| [`paletas/paletas.ts`](paletas/paletas.ts) | Screen updates and events. |
| [`paletas/geracao.ts`](paletas/geracao.ts) | Palette generation and duplicate removal. |
| [`paletas/cor.ts`](paletas/cor.ts) | Color conversions, CIEDE2000, and vision simulation. |
| [`docs/estudo-delta-e.pt-BR.md`](docs/estudo-delta-e.pt-BR.md) | Original inspection, ΔE background, and bibliography. |

## Contributing

Create a branch for your change and open a pull request describing the problem, your solution, and how you checked the result.

Before submitting interface changes, check HEX input, all five palettes, and all four vision modes in the browser. For calculation changes, compare results against the [reference data from Sharma, Wu, and Dalal](https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/). Run `bun test` and `bun run build` before submitting your contribution.

When changing usage documentation, keep the Portuguese and English versions aligned.

## Further reading

The [original ΔE study](docs/estudo-delta-e.pt-BR.md), in Portuguese, includes the app inspection, the evolution of color-difference formulas, and references from CIE, Color.js, X-Rite, Sharma, Wu, and Dalal, and Leonardo. It is preserved as a historical record; its observations refer to the inspection described in that document.

## Automated accessibility checks

With Node.js and Google Chrome installed, run `bun run test:a11y`. The check uses the local build without a server. It covers the light and dark themes at 1440 × 900 and 390 × 900 with axe-core (WCAG A and AA rules), keyboard checks for opening and closing dialogs, and text and icon contrast samples against the rendered background.

The command writes `test-results/acessibilidade.json` and exits with an error for violations or sampled contrast below 4.5:1 for small text or 3:1 for large text and icons. The `revisar` list contains inconclusive checks. Sampling uses the default starting color and visible parts of the first palette and header. This audit cannot certify conformance or replace manual keyboard, screen reader, and chart color differentiation tests.

## License

Distributed under the [MIT license](LICENSE).
