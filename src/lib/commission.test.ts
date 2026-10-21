import { test } from 'node:test';
import { strictEqual } from 'node:assert';
import { calcCommission } from './commission';
test('KES 1000 sale records KES 50 commission at 5 percent',()=>{strictEqual(calcCommission(1000,5).commission,50);});
test('KES 1000 sale leaves KES 950 for the creator',()=>{strictEqual(calcCommission(1000,5).creatorShare,950);});
