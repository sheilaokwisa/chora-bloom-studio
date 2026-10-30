import { test } from 'node:test';
import { strictEqual } from 'node:assert';
import { csvFile, portfolioFile } from './guardian-downloads';
test('Portfolios exclude unapproved creators and creations',()=>{
  const result=portfolioFile([{id:'one',display_name:'Approved child',bio:null,status:'approved'},{id:'two',display_name:'Hidden child',bio:null,status:'pending'}],[{creator_id:'one',title:'Visible painting',status:'approved'},{creator_id:'one',title:'Hidden painting',status:'draft'}]);
  strictEqual(result.includes('Visible painting'),true);
  strictEqual(result.includes('Hidden painting'),false);
  strictEqual(result.includes('Hidden child'),false);
});
test('CSV exports neutralize spreadsheet formulas',()=>{strictEqual(csvFile([{name:'=1+1'}]),'"name"\r\n"\'=1+1"');});