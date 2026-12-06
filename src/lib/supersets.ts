/** Fasst aufeinanderfolgende Einträge zu Gruppen zusammen (Superset = mit dem vorherigen verbunden). */
export function groupSupersets<T extends { superset_with_prev: boolean }>(items: T[]): T[][] {
  const groups: T[][] = [];
  items.forEach((it, i) => {
    if (i > 0 && it.superset_with_prev && groups.length) groups[groups.length - 1].push(it);
    else groups.push([it]);
  });
  return groups;
}
