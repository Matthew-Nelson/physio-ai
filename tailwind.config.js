const { join } = require('path');

/**
 * Root Tailwind configuration for Physio AI Platform
 *
 * This config provides:
 * - shadcn/ui base theme (shared across all apps)
 * - Clinical design tokens (severity, SOAP, status colors)
 * - Clinical typography and spacing
 *
 * Apps should use `presets: [require('../../tailwind.config.js')]` to inherit.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: [
    join(__dirname, 'libs/ui/src/**/*.{ts,tsx,html}'),
    join(__dirname, 'apps/clinician-web/src/**/*.{ts,tsx,html}'),
  ],
  theme: {
    extend: {
      colors: {
        // shadcn/ui base colors
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        // Clinical severity scale (WCAG AAA compliant)
        clinical: {
          normal: {
            DEFAULT: '#16a34a',  // Green 600
            light: '#dcfce7',    // Green 100
            dark: '#15803d',     // Green 700
            text: '#166534',     // Green 800
          },
          caution: {
            DEFAULT: '#d97706',  // Amber 600
            light: '#fef3c7',    // Amber 100
            dark: '#b45309',     // Amber 700
            text: '#92400e',     // Amber 800
          },
          warning: {
            DEFAULT: '#dc2626',  // Red 600
            light: '#fee2e2',    // Red 100
            dark: '#b91c1c',     // Red 700
            text: '#991b1b',     // Red 800
          },
          critical: {
            DEFAULT: '#991b1b',  // Red 800
            light: '#fef2f2',    // Red 50
            dark: '#7f1d1d',     // Red 900
            text: '#7f1d1d',     // Red 900
          },
        },

        // SOAP context colors (vertical sidebar tabs)
        soap: {
          subjective: {
            DEFAULT: '#2563eb',  // Blue 600
            light: '#dbeafe',    // Blue 100
            hover: '#1e40af',    // Blue 700
            text: '#1e3a8a',     // Blue 900
            border: '#93c5fd',   // Blue 300
          },
          objective: {
            DEFAULT: '#7c3aed',  // Violet 600
            light: '#ede9fe',    // Violet 100
            hover: '#6d28d9',    // Violet 700
            text: '#5b21b6',     // Violet 800
            border: '#c4b5fd',   // Violet 300
          },
          assessment: {
            DEFAULT: '#0891b2',  // Cyan 600
            light: '#cffafe',    // Cyan 100
            hover: '#0e7490',    // Cyan 700
            text: '#164e63',     // Cyan 900
            border: '#67e8f9',   // Cyan 300
          },
          plan: {
            DEFAULT: '#059669',  // Emerald 600
            light: '#d1fae5',    // Emerald 100
            hover: '#047857',    // Emerald 700
            text: '#065f46',     // Emerald 800
            border: '#6ee7b7',   // Emerald 300
          },
        },

        // Status colors (semantic)
        status: {
          active: {
            DEFAULT: '#16a34a',
            light: '#dcfce7',
            text: '#166534',
          },
          pending: {
            DEFAULT: '#d97706',
            light: '#fef3c7',
            text: '#92400e',
          },
          completed: {
            DEFAULT: '#64748b',
            light: '#f1f5f9',
            text: '#475569',
          },
          cancelled: {
            DEFAULT: '#dc2626',
            light: '#fee2e2',
            text: '#991b1b',
          },
          in_progress: {
            DEFAULT: '#2563eb',
            light: '#dbeafe',
            text: '#1e3a8a',
          },
          draft: {
            DEFAULT: '#9333ea',
            light: '#f3e8ff',
            text: '#6b21a8',
          },
        },

        // Clinical data type colors
        data: {
          rom: '#7c3aed',        // Violet
          vitals: '#dc2626',     // Red
          labs: '#0891b2',       // Cyan
          imaging: '#6366f1',    // Indigo
          medication: '#ec4899', // Pink
          allergy: '#f59e0b',    // Amber
        },
      },

      // Clinical typography (data-dense, scannable)
      fontSize: {
        'clinical-2xs': ['0.625rem', { lineHeight: '0.875rem', letterSpacing: '0.01em' }],
        'clinical-xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.01em' }],
        'clinical-sm': ['0.8125rem', { lineHeight: '1.25rem', letterSpacing: '0.005em' }],
        'clinical-base': ['0.9375rem', { lineHeight: '1.5rem' }],
        'clinical-lg': ['1.0625rem', { lineHeight: '1.75rem' }],
      },

      // Clinical spacing
      spacing: {
        'clinical-xs': '0.375rem',
        'clinical-sm': '0.625rem',
        'clinical-md': '0.875rem',
        'clinical-lg': '1.125rem',
        'clinical-xl': '1.5rem',
      },

      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        'clinical': '0.375rem',
        'clinical-lg': '0.5rem',
        'clinical-xl': '0.75rem',
      },
    },
  },
  plugins: [],
}
