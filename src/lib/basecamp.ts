/**
 * Parse a Basecamp URL into account / project / (optional) to-do-list IDs.
 *
 * Handles:
 *   Project URL:    https://3.basecamp.com/4564679/projects/12345678
 *   To-do list URL: https://3.basecamp.com/4564679/buckets/12345678/todolists/98765432
 *   Bucket URL:     https://3.basecamp.com/4564679/buckets/12345678/...
 *
 * In Basecamp a "bucket" == the project, so buckets/{id} gives the project id.
 */
export function parseBasecampUrl(url: string | null | undefined): {
  accountId: string | null;
  projectId: string | null;
  todolistId: string | null;
} {
  if (!url) return { accountId: null, projectId: null, todolistId: null };

  // To-do list URL — gives us the exact list to drop the to-do into.
  const list = url.match(
    /basecamp\.com\/(\d+)\/buckets\/(\d+)\/todolists\/(\d+)/,
  );
  if (list) {
    return { accountId: list[1], projectId: list[2], todolistId: list[3] };
  }

  // Project URL.
  const proj = url.match(/basecamp\.com\/(\d+)\/projects\/(\d+)/);
  if (proj) {
    return { accountId: proj[1], projectId: proj[2], todolistId: null };
  }

  // Any other bucket URL — at least get the project id.
  const bucket = url.match(/basecamp\.com\/(\d+)\/buckets\/(\d+)/);
  if (bucket) {
    return { accountId: bucket[1], projectId: bucket[2], todolistId: null };
  }

  return { accountId: null, projectId: null, todolistId: null };
}
