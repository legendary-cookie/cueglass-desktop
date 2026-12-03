import {describe,it,expect} from 'vitest';
import {chineseScriptText} from '../src/chinese-script';
describe('Chinese script conversion',()=>{
 it('turns Traditional transcripts into Simplified by default',()=>{expect(chineseScriptText('亞馬遜河也是地球上最寬的河流','simplified')).toBe('亚马逊河也是地球上最宽的河流');expect(chineseScriptText('你為什麼想加入我們公司?','simplified')).toBe('你为什么想加入我们公司?');});
 it('can produce Traditional instead',()=>{expect(chineseScriptText('你为什么想加入我们公司','traditional')).toBe('你為什麼想加入我們公司');});
 it('leaves other languages and Japanese alone',()=>{for(const s of ['How would you debug that?','Расскажите о проекте','ما هي أكبر نقاط قوتك','今日は会社に行きます'])expect(chineseScriptText(s,'simplified')).toBe(s);});
 it('uses the speech language for Han-only text and checks kana in Auto or mixed speech',()=>{
  const text='東京大学。';
  for(const lang of ['ja','en','ko'] as const)expect(chineseScriptText(text,'simplified',lang)).toBe(text);
  for(const lang of ['zh','yue','auto'] as const)expect(chineseScriptText(text,'simplified',lang)).toBe('东京大学。');
  for(const kana of ['です','ﾃﾞｽ'])expect(chineseScriptText(text+kana,'simplified','auto')).toBe(text+kana);
 });
});
