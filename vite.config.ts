/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from 'vite-plugin-svgr'
import path from 'node:path'
import { execSync } from 'node:child_process'

/**
 * WHEN THIS BUILD WAS CUT — read once, at build time, and baked in.
 *
 * The Prototypes card prints it ("Shipped 10 Dec, 8:46 AM") so a reviewer can
 * see how old the thing behind the link is. It is the COMMIT date of `HEAD`,
 * not the time the build ran: Netlify may rebuild an unchanged commit, and
 * "shipped" should mean when the work landed.
 *
 * ⚠ THE FALLBACK IS THE BUILD CLOCK, and it is a lie by a few minutes rather
 * than a crash. Any checkout without git history — a tarball, a sandbox —
 * would otherwise fail the build over a date on a card.
 */
function headCommittedAt(): string {
  try {
    return execSync('git log -1 --format=%cI', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return new Date().toISOString()
  }
}

export default defineConfig({
  plugins: [
    svgr({ include: '**/*.svg?react', svgrOptions: { icon: true, svgo: true } }),
    react(),
    tailwindcss(),
  ],
  // Bind to the port the launcher assigns via the PORT env var (autoPort),
  // falling back to 5200 for a plain `npm run dev`. `strictPort` fails fast
  // rather than silently rolling to a higher port (which made the Claude
  // Preview tool hit the wrong app's URL).
  //
  // One port per dashboard, and they must all differ:
  //   5180  Common LMS   (jill-dashboard-ux-designs)
  //   5190  PartnerHub   (partnerhub-ux-dashboard)
  //   5200  XCEL         (this repo)
  //
  // Do not "align" them. Every one of these repos sets strictPort, so two sharing
  // a port means whichever starts second dies with EADDRINUSE while the browser
  // keeps serving the first. Because all three dashboards look alike, that reads
  // as "the new dashboard is showing the old project's rows" rather than as a
  // port error — and the error is above the prompt where it is easy to miss.
  // This exact confusion cost real time on the PartnerHub port. Running two or
  // three side by side is the normal case when porting a change between them.
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5200,
    strictPort: true,
  },
  define: {
    __SHIPPED_AT__: JSON.stringify(headCommittedAt()),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Never pick up test files inside git worktrees / deps. Leftover
    // `.claude/worktrees/*` copies (from isolated agent runs) carry stale,
    // provider-less test files that fail on their own and pollute runs.
    exclude: ['**/node_modules/**', '**/dist/**', '**/.claude/**'],
  },
})
