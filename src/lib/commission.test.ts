import { test, expect } from 'bun:test';
import { calcCommission } from './commission';
test('KES 1000 sale records KES 50 commission at 5 percent',()=>{expect(calcCommission(1000,5).commission).toBe(50);});
test('KES 1000 sale leaves KES 950 for the creator',()=>{expect(calcCommission(1000,5).creatorShare).toBe(950);});
