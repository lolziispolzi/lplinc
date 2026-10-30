/** Joins a path onto the deploy base, so links work under /lplinc/ and at a root domain alike. */
export const url = (path = "") => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}/${path.replace(/^\//, "")}`;
};
