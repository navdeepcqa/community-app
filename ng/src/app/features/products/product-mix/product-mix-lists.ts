import { MixProduct } from './product-mix.api';

/**
 * The "restrict"/"allow" buttons of the product mix screens (Add/ViewProductMixController.js): moves the products
 * selected in one list to the other, then drops the moved ids from the selection. Same `for…in` + `splice` walk as
 * the legacy code, so even its handling of several selected rows is unchanged.
 */
export function moveProducts(selected: (number | string)[], from: MixProduct[], to: MixProduct[], withBorrowerCycle: boolean): void {
  for (const i in selected) {
    for (const j in from) {
      // eslint-disable-next-line eqeqeq
      if (from[j].id == selected[i]) {
        const moved: MixProduct = { id: selected[i], name: from[j].name };
        if (withBorrowerCycle) {
          moved.includeInBorrowerCycle = from[j].includeInBorrowerCycle;
        }
        to.push(moved);
        from.splice(Number(j), 1);
      }
    }
  }
  for (const i in selected) {
    for (const j in to) {
      // eslint-disable-next-line eqeqeq
      if (to[j].id == selected[i]) {
        selected.splice(Number(i), 1);
      }
    }
  }
}

/** Request body: the restricted product ids in list order. */
export function restrictedIds(restricted: MixProduct[]): (number | string)[] {
  const ids: (number | string)[] = [];
  for (const i in restricted) {
    ids[Number(i)] = restricted[i].id;
  }
  return ids;
}
