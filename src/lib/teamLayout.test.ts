import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardWidthClass, lastName, rowContainerClass, sortByLastName } from './teamLayout';

test('lastName takes the final word and ignores nicknames', () => {
  assert.equal(lastName('Yilun (Allen) Huang'), 'Huang');
  assert.equal(lastName('Md Hedayatullah Maktoomi'), 'Maktoomi');
  assert.equal(lastName('Tu'), 'Tu');
});

test('sortByLastName orders by surname without mutating the input', () => {
  const input = [{ name: 'Zhengyang (Mark) Zhang' }, { name: 'Yuncheng Tu' }, { name: 'Mahdi Alesheikh' }];
  const out = sortByLastName(input).map((p) => p.name);
  assert.deepEqual(out, ['Mahdi Alesheikh', 'Yuncheng Tu', 'Zhengyang (Mark) Zhang']);
  assert.equal(input[0].name, 'Zhengyang (Mark) Zhang');
});

test('four people lay out 2 x 2, other counts three per row', () => {
  assert.ok(!cardWidthClass(4).includes('lg:'));
  assert.ok(cardWidthClass(5).includes('lg:w-[calc(33.333%-1rem)]'));
  assert.ok(rowContainerClass(4).includes('max-w-3xl'));
  assert.ok(!rowContainerClass(5).includes('max-w-3xl'));
});
