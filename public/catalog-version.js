export function catalogTime(catalog) {
  const stamped = catalog?.publishedAt;
  if (typeof stamped === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(stamped)) {
    const time = Date.parse(stamped);
    if (Number.isFinite(time)) return time;
  }
  return Date.parse(catalog?.updated);
}

export const newerCatalog = (candidate, current) => catalogTime(candidate) > catalogTime(current);
