import { cloudflare } from '@cloudflare/vite-plugin';
import { ngp } from '@push-based/vite-plugin-ngp';
import { defineConfig } from 'vite-plus';
import { guides } from './guides/plugin.ts';
import { offline } from './scripts/offline-manifest.ts';

/** The commit a build came from, reported with the anonymous usage statistics. */
const build = (process.env['GITHUB_SHA'] ?? 'local').slice(0, 7);

export default defineConfig(({ mode }) => ({
  define: { __FEENLAND_BUILD__: JSON.stringify(build) },
  plugins: [
    ngp({
      budgets: [
        // The player system (#514) runs on every page, and the catalog knows every level. The words
        // come one language at a time (#518) and do not count here.
        { type: 'initial', maximumWarning: '500kB', maximumError: '880kB' },
        { type: 'anyComponentStyle', maximumWarning: '4kB', maximumError: '12kB' },
      ],
    }),
    // The list of files offline play stores (docs/architecture/offline.md). `offline({ off: true })`
    // switches it off on every device.
    offline(),
    // The public pages for parents and teachers, /de/ and the like (docs/guides.md).
    guides(),
    // Vitest runs the specs in jsdom, not in the Workers runtime.
    mode !== 'test' && cloudflare(),
  ],
  // `@feenland/ui` and any other alias come from the paths in tsconfig.json.
  resolve: { tsconfigPaths: true },
  server: { port: 4200 },
  lint: {
    ignorePatterns: ['dist/**', '.agents/**', '.claude/**'],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: { typeAware: true, typeCheck: true },
    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',
      // Interface methods such as a loader world's `setState(_: null)` take a parameter they ignore.
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      // The 3D worlds copy a collection before looping over it on purpose: the loop body removes
      // the item it is looking at, which would skip the next one in a live Set, Map or children list.
      'unicorn/no-useless-spread': 'off',
      // Labels and ids are spread into code points on purpose; none of them hold emoji.
      'typescript/no-misused-spread': 'off',
    },
    overrides: [
      {
        // The app reaches the design system only through its public entry point.
        files: ['src/**/*.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: 'packages/',
                  message: "Import the design system from '@feenland/ui', not by path.",
                },
              ],
            },
          ],
        },
      },
      {
        // Layers: core and shared sit below the games, so they never import a page or the app
        // root (docs/architecture/layers.md). The app assembles them in app.config.ts.
        files: ['src/app/core/**/*.ts', 'src/app/shared/**/*.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: 'packages/',
                  message: "Import the design system from '@feenland/ui', not by path.",
                },
                {
                  regex: '/pages/|^\\.\\./(\\.\\./)*(app|app\\.config|app\\.routes|game-catalog)$',
                  message:
                    'core and shared must not import a page or the app root; pass it in or provide it from app.config.ts.',
                },
              ],
            },
          ],
        },
      },
      {
        // Each game keeps to its own folder: what two games share lives in shared/ or core/.
        files: ['src/app/pages/**/*.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: 'packages/',
                  message: "Import the design system from '@feenland/ui', not by path.",
                },
                {
                  regex: '^\\.\\./[a-z][a-z-]*/',
                  message:
                    "A page must not import another page's folder; move what they share to shared/ or core/.",
                },
              ],
            },
          ],
        },
      },
      {
        // Home, the games hub and the completion screen summarise other games on purpose, and
        // specs may wire pages together.
        files: [
          'src/app/pages/welcome/**/*.ts',
          'src/app/pages/games/**/*.ts',
          'src/app/pages/completion/**/*.ts',
          'src/app/pages/**/*.spec.ts',
        ],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: 'packages/',
                  message: "Import the design system from '@feenland/ui', not by path.",
                },
              ],
            },
          ],
        },
      },
      {
        // Specs may wire the real catalog and pages together.
        files: ['src/app/core/**/*.spec.ts', 'src/app/shared/**/*.spec.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: 'packages/',
                  message: "Import the design system from '@feenland/ui', not by path.",
                },
              ],
            },
          ],
        },
      },
      {
        // @feenland/ui holds dumb components only: no app code, services, routing, forms or 3D.
        files: ['packages/ui/**/*.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              paths: [
                {
                  name: '@angular/core',
                  importNames: ['inject', 'Injectable', 'Service'],
                  message: 'Design-system components take data through inputs; the app injects.',
                },
                { name: '@angular/router', message: 'Project a link from the app instead.' },
                { name: '@angular/forms', message: 'Forms belong to the app.' },
                { name: 'three', message: '3D scenes belong to the app.' },
              ],
              patterns: [
                {
                  regex: '^\\.\\./\\.\\./|/src/app/|^@feenland/',
                  message: 'The design system must not import the app or itself by name.',
                },
              ],
            },
          ],
        },
      },
      {
        // Specs save, stub and restore methods such as Storage.prototype.setItem and pass spies
        // to expect(), which reads them unbound by design.
        files: ['src/**/*.spec.ts'],
        rules: { 'typescript/unbound-method': 'off' },
      },
    ],
  },
  fmt: {
    printWidth: 100,
    singleQuote: true,
    // Component templates use Angular's control flow (@if, @for), which plain HTML formatting flattens.
    associations: [{ files: ['src/app/**/*.html'], language: 'angular-html' }],
    ignorePatterns: [
      'dist/**',
      '.agents/**',
      '.claude/**',
      '.impeccable/**',
      'docs/screenshots/**',
      // Sprite-sheet frame data written by the image tooling.
      'public/images/**/*.json',
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.spec.ts', 'packages/*/src/**/*.spec.ts', 'guides/**/*.spec.ts'],
    setupFiles: ['src/test-setup.ts'],
    // The CI machine is several times slower than a laptop and runs the files side by side:
    // specs that draw a whole page passed 5 s there now and then and stopped a deploy.
    testTimeout: 20_000,
  },
  // The pre-commit hook in .vite-hooks runs `vp staged`, which formats and lints the staged files.
  staged: {
    '*': 'vp check --fix',
  },
  // `vp run <task>`. Tasks are cached: a rerun with unchanged inputs replays the last result.
  run: {
    tasks: {
      // Compiles packages/ui/tokens.json into packages/ui/styles/tokens.css.
      tokens: 'node packages/ui/scripts/build-tokens.mjs',
      // Everything CI checks before a pull request can merge.
      ready: {
        command: ['vp check --deny-warnings', 'vp test run', 'vp build'],
        // The Cloudflare plugin writes .wrangler/ during the build; it is not an input of any step.
        cache: { input: [{ auto: true }, '!.wrangler/**'] },
      },
      // Prints the anonymous usage statistics; needs CLOUDFLARE_ANALYTICS_TOKEN (docs/analytics.md).
      stats: { command: 'vpx scripts/usage-stats.ts', cache: false },
      // Production deployment. Wrangler reads CLOUDFLARE_API_TOKEN, which Vite Task passes through.
      deploy: {
        command: 'wrangler deploy',
        dependsOn: ['ready'],
        cache: false,
      },
    },
  },
}));
