const { join } = require('path');

/**
 * Clinician Web App Tailwind Configuration
 *
 * Inherits from root config via presets (clinical design tokens + shadcn/ui theme).
 * Only defines app-specific content paths and any app-specific overrides.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  presets: [require('../../tailwind.config.js')],
  content: [
    join(__dirname, '{src,pages,components,app}/**/*!(*.stories|*.spec).{ts,tsx,html}'),
    // Include shared UI library
    join(__dirname, '../../libs/ui/src/**/*.{ts,tsx}'),
  ],
  // App-specific theme extensions (if any) go here
  // Most theme is inherited from root preset
  plugins: [],
}

