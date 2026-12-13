export type RedirectSearch = {
  next?: string;
  redirect?: string;
};

export type PublishedSearch = {
  user?: number;
};

function searchString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

function searchUserId(value: unknown): number | undefined {
  const id =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function validateRedirectSearch(
  search: Record<string, unknown>,
): RedirectSearch {
  return {
    next: searchString(search.next),
    redirect: searchString(search.redirect),
  };
}

export type ConnectSearch = {
  request?: string;
};

export function validateConnectSearch(
  search: Record<string, unknown>,
): ConnectSearch {
  return { request: searchString(search.request) };
}

export function validatePublishedSearch(
  search: Record<string, unknown>,
): PublishedSearch {
  return { user: searchUserId(search.user) };
}
