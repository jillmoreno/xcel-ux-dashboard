/**
 * The build-time stamp `vite.config.ts` bakes in — the ISO commit date of the
 * `HEAD` the build was cut from. Read by the Prototypes card.
 *
 * ⚠ A `define`, not an env var: it is replaced in the source at build time, so
 * it exists in every bundle and in Vitest (which reads the same config), and
 * there is no runtime fetch to fail.
 */
declare const __SHIPPED_AT__: string
