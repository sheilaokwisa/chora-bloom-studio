import { test } from 'node:test';
import { strictEqual, throws, doesNotThrow } from 'node:assert';
import { categoryAvailable, requireCategoryAvailable } from './category-availability';

test('Coming-soon marketplace categories cannot accept creations or purchases', () => {
  throws(() => requireCategoryAvailable({ active: true, status: 'coming_soon' }));
});
test('Activation enables the marketplace category', () => {
  doesNotThrow(() => requireCategoryAvailable({ active: true, status: 'available' }));
});
test('Hidden or missing marketplace categories remain unavailable', () => {
  strictEqual(categoryAvailable({ active: false, status: 'available' }), false);
  strictEqual(categoryAvailable(null), false);
});