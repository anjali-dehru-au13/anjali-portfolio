import type { Product } from './types';
import { categories } from '../../shared/catalogue.mjs';

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function isProduct(value: unknown): value is Product {
  return (
    record(value) &&
    ['id', 'name', 'category', 'description', 'icon', 'plan'].every(
      (key) => typeof value[key] === 'string' && (value[key] as string).length > 0,
    ) &&
    categories.includes(value.category as string) &&
    /^tool-\d{2}$/.test(value.id as string) &&
    integer(value.priceCents) &&
    integer(value.seats) &&
    value.seats > 0 &&
    record(value.features) &&
    ['export', 'sso', 'api'].every(
      (key) => typeof (value.features as Record<string, unknown>)[key] === 'boolean',
    )
  );
}
