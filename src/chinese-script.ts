import {Converter} from 'opencc-js';
import type {ChineseScript,SpeechLanguage} from './languages';
// Whisper's prompt hint alone left 5 of 12 Mandarin test transcripts in Traditional characters,
// so the transcript is converted to the chosen script after transcription.
let toSimplified:((s:string)=>string)|undefined,toTraditional:((s:string)=>string)|undefined;
const han=/\p{Script=Han}/u,kana=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;
export function chineseScriptText(text:string,script:ChineseScript,language:SpeechLanguage|'yue'='auto'):string{
 if(!han.test(text)||!(language==='zh'||language==='yue'||language==='auto'&&!kana.test(text)))return text;
 if(script==='traditional')return (toTraditional??=Converter({from:'cn',to:'tw'}))(text);
 return (toSimplified??=Converter({from:'t',to:'cn'}))(text);
}
