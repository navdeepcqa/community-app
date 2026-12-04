import { GlAccountOptionsByType, NamedItem } from '../accounting.models';

/**
 * `scope.updateActivityOptions(activityId)`: the GL accounts offered for a financial activity (asset accounts for
 * 100–103, liabilities for 200/201, equity for 300). `null` for any other activity, where the list stays as it is.
 */
export function accountOptionsFor(activityId: number | undefined, options: GlAccountOptionsByType): { list: NamedItem[] | undefined } | null {
  if (activityId === 100 || activityId === 101 || activityId === 102 || activityId === 103) {
    return { list: options.assetAccountOptions };
  } else if (activityId === 200 || activityId === 201) {
    return { list: options.liabilityAccountOptions };
  } else if (activityId === 300) {
    return { list: options.equityAccountOptions };
  }
  return null;
}
