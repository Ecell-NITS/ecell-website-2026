import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Build a URL-safe blog slug from a title, e.g. `my-blog-title`.
 */
export function blogSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Link to a blog. Accepted blogs open the public page by id.
 * Pending and draft blogs open the private preview page.
 */
export function blogHref(blog: {
  id: string;
  isAccepted?: boolean | null;
}): string {
  return blog.isAccepted === true
    ? `/blog/${encodeURIComponent(blog.id)}`
    : `/blog/draft/${encodeURIComponent(blog.id)}`;
}
