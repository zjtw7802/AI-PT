/**
 * Temporary file transfer store for cross-page navigation.
 *
 * Problem: File objects cannot survive React Router navigation via location.state
 * because they are not serialisable.
 *
 * Solution: stash files in a module-level variable before navigate(),
 * then consume (and clear) them on the destination page mount.
 */

let _pending: File[] = []

/** Stash files before navigating away. */
export function stashFiles(files: File[]) {
  _pending = files
}

/**
 * Retrieve stashed files (one-time read).
 * Calling this clears the stash so files are not leaked.
 */
export function consumeFiles(): File[] {
  const files = _pending
  _pending = []
  return files
}
