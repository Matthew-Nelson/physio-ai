import type { StorybookConfig } from "@storybook/nextjs-vite";
import { dirname, join } from "path"
import { fileURLToPath } from "url"

// Get current directory in ESM
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
* This function is used to resolve the absolute path of a package.
* It is needed in projects that use Yarn PnP or are set up within a monorepo.
* ESM-compatible version using path resolution from node_modules.
*/
function getAbsolutePath(value: string): string {
  return join(__dirname, '../node_modules', value)
}

const config: StorybookConfig = {
  "stories": [
    "../libs/ui/src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../libs/ui/src/**/*.mdx"
  ],
  "addons": [
    getAbsolutePath('@chromatic-com/storybook'),
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-onboarding'),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-vitest")
  ],
  "framework": {
    "name": getAbsolutePath("@storybook/nextjs-vite"),
    "options": {}
  }
};

export default config;
