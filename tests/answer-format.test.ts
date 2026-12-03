import {describe,it,expect} from 'vitest';
import {answerBlocks,boldParts,splitInlineList} from '../src/ui/answer-format';
describe('answer presentation',()=>{
 it('promotes the first nonempty line and preserves list numbers and plain paragraphs',()=>{
  expect(answerBlocks('\n Direct answer\r\n\n3. First point\n4) Next point\n- A bullet\n* Another\n• Last\nPlain paragraph')).toEqual([{kind:'lead',text:'Direct answer'},{kind:'ordered',text:'First point',number:3},{kind:'ordered',text:'Next point',number:4},{kind:'bullet',text:'A bullet'},{kind:'bullet',text:'Another'},{kind:'bullet',text:'Last'},{kind:'paragraph',text:'Plain paragraph'}]);
 });
 it('keeps markup and incomplete streamed bold as literal text',()=>{
  expect(boldParts('<img onerror=alert(1)> **safe** **unfinished')).toEqual([{text:'<img onerror=alert(1)> ',bold:false},{text:'safe',bold:true},{text:' **unfinished',bold:false}]);expect(answerBlocks('')).toEqual([]);
 });
 it('handles a numbered opening and preserves unsupported formatting',()=>{
  expect(answerBlocks('1. **Start here**\n## Heading\n`code`')).toEqual([{kind:'lead',text:'**Start here**',number:1},{kind:'paragraph',text:'## Heading'},{kind:'paragraph',text:'`code`'}]);
 });
});
describe('inline numbered lists',()=>{
 it('splits a 1,2,3 run written on one line',()=>{expect(splitInlineList('我的主要缺点是过于追求完美。1. Situation： A。2. Task： B。3. Action： C')).toEqual(['我的主要缺点是过于追求完美。','1. Situation： A。','2. Task： B。','3. Action： C']);});
 it('leaves numbers that are not a list alone',()=>{expect(splitInlineList('p99 dropped 420ms to 180ms in 3.5 weeks.')).toEqual(['p99 dropped 420ms to 180ms in 3.5 weeks.']);expect(splitInlineList('Step 2. only')).toEqual(['Step 2. only']);});
 it('feeds answerBlocks',()=>{expect(answerBlocks('Lead. 1. One 2. Two').map(b=>b.kind)).toEqual(['lead','ordered','ordered']);});
});
