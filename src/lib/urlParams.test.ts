import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chainStage, decodeParams, defaultsOf, encodeParams, listOf, matchOp, numberText, numberValue, oneOf, type ChainStage, type MatchOp, type Schema } from './urlParams';

interface Demo {
  er: string;
  nx: number;
  taper: 'uniform' | 'cosine';
}

const demo: Schema<Demo> = {
  er: numberText('4.4', { min: 1 }),
  nx: numberValue(8, { min: 1, max: 16, integer: true }),
  taper: oneOf<Demo['taper']>('uniform', ['uniform', 'cosine']),
};

test('defaults leave the query string empty', () => {
  assert.equal(encodeParams(defaultsOf(demo), demo), '');
  assert.deepEqual(decodeParams('', demo), { er: '4.4', nx: 8, taper: 'uniform' });
});

test('non-default values round-trip and defaults are omitted', () => {
  const values: Demo = { er: '3.55', nx: 8, taper: 'cosine' };
  const search = encodeParams(values, demo);
  assert.equal(search, '?er=3.55&taper=cosine');
  assert.deepEqual(decodeParams(search, demo), values);
});

test('malformed and out-of-range values fall back to the default', () => {
  for (const er of ['', 'abc', '0.5', '1e999', '0x10', '+5', '5.', ' 5', 'NaN', 'Infinity']) {
    assert.equal(decodeParams(`?er=${encodeURIComponent(er)}`, demo).er, '4.4', JSON.stringify(er));
  }
  for (const nx of ['0', '17', '2.5', '-3', 'x']) assert.equal(decodeParams(`?nx=${nx}`, demo).nx, 8, nx);
  assert.equal(decodeParams('?taper=kaiser', demo).taper, 'uniform');
  assert.equal(decodeParams('?%E0%A4%A&er=%', demo).er, '4.4');
});

test('an unfinished input is left out of the link', () => {
  assert.equal(encodeParams({ er: '', nx: 8, taper: 'uniform' }, demo), '');
});

test('exclusive bounds reject the bound itself', () => {
  const schema = { pm: numberText('45', { above: 0, below: 90 }) };
  assert.equal(decodeParams('?pm=0', schema).pm, '45');
  assert.equal(decodeParams('?pm=90', schema).pm, '45');
  assert.equal(decodeParams('?pm=89.9', schema).pm, '89.9');
});

test('parameters the schema does not own are kept', () => {
  assert.equal(encodeParams({ er: '2.2', nx: 8, taper: 'uniform' }, demo, '?utm=a&er=9'), '?utm=a&er=2.2');
});

test('a cascade chain round-trips, including an empty one', () => {
  const def: ChainStage<'LNA' | 'Mixer'>[] = [{ kind: 'LNA', gain: 15, nf: 1.5, oip3: 20 }];
  const schema: Schema<{ chain: ChainStage<'LNA' | 'Mixer'>[] }> = { chain: listOf(def, chainStage(['LNA', 'Mixer'] as const), 3) };
  const chain: ChainStage<'LNA' | 'Mixer'>[] = [...def, { kind: 'Mixer', gain: -6.5, nf: 6, oip3: 15 }];
  const search = encodeParams({ chain }, schema);
  assert.equal(search, '?chain=LNA:15:1.5:20,Mixer:-6.5:6:15');
  assert.deepEqual(decodeParams(search, schema).chain, chain);
  assert.equal(encodeParams({ chain: [] }, schema), '?chain=');
  assert.deepEqual(decodeParams('?chain=', schema).chain, []);
  for (const bad of ['PA:1:2:3', 'LNA:1:2', 'LNA:1:2:3:4', 'LNA:a:2:3', 'LNA:1:2:3,', Array(4).fill('LNA:1:2:3').join(',')]) {
    assert.deepEqual(decodeParams(`?chain=${bad}`, schema).chain, def, bad);
  }
});

test('matching operations round-trip', () => {
  const schema: Schema<{ ops: MatchOp[] }> = { ops: listOf<MatchOp>([], matchOp, 8) };
  const ops: MatchOp[] = [
    { type: 'series', value: 37.5 },
    { type: 'shunt', value: -0.0123456789 },
    { type: 'series', value: 0 },
  ];
  const search = encodeParams({ ops }, schema);
  assert.equal(search, '?ops=s:37.5,p:-0.0123456789,s:0');
  assert.deepEqual(decodeParams(search, schema).ops, ops);
  for (const bad of ['x:1', 's:', 's', 's:1:2']) assert.deepEqual(decodeParams(`?ops=${bad}`, schema).ops, [], bad);
});
