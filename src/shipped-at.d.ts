/**
 * The build-time stamp `vite.config.ts` bakes in — the ISO commit date of the
 * `HEAD` the build was cut from. Read by the Prototypes card.
 *
 * ⚠ A `define`, not an env var: it is replaced in the source at build time, so
 * it exists in every bundle and in Vitest (which reads the same config), and
 * there is no runtime fetch to fail.
 */
declare const __SHIPPED_AT__: string

/**
 * The branch notes pages on this build — every `public/demos/*.html`, read
 * and parsed by `vite.config.ts`. Read through `src/data/branchNotes.ts`.
 */
declare const __BRANCH_NOTES__: import('./data/branchNotesParse').BranchNote[]

/** The branch this build was cut from (`main` on production). */
declare const __BUILD_BRANCH__: string

/**
 * The component pages on this build — every `public/components/*.html`
 * (2026-12-14, the pilot). Read through `src/data/branchNotes.ts`.
 */
declare const __COMPONENT_PAGES__: import('./data/branchNotesParse').ComponentPage[]
