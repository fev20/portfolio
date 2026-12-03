import {auditVault, maxNoteBytes} from './lib/vault.js';
import {inspectFirmware,compareBytes} from './lib/firmware.js';
async function readVault(files) {
  if (!Array.isArray(files) || files.length > 20000) throw Error('파일은 최대 20,000개까지 선택하세요.');
  let total = 0, notes = 0;
  const raw = [];
  for (const {path, file} of files) {
    if (!file) { raw.push({path}); continue; }
    total += file.size;
    if (++notes > 4000 || total > 50*1024*1024 || file.size > maxNoteBytes) throw Error('노트는 파일당 2 MiB, 최대 4,000개, 합계 50 MiB까지 검사할 수 있습니다.');
    const bytes = await file.arrayBuffer();
    let text;
    try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
    catch { throw Error('노트를 읽지 못했습니다. UTF-8 형식인지 확인하세요.'); }
    raw.push({path,text});
  }
  return raw;
}
self.onmessage=async({data})=>{try{let result;
  if(data.type==='audit')result=auditVault(data.files,data.options);
  else if(data.type==='audit-files')result=auditVault(await readVault(data.files), data.options);
  else if(data.type==='firmware'){const bytes=new Uint8Array(await data.file.arrayBuffer());result=inspectFirmware(bytes);const hash=await crypto.subtle.digest('SHA-256',bytes);result.sha256=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');result.preview=bytes.slice(0,256);}
  else if(data.type==='compare')result=compareBytes(new Uint8Array(await data.a.arrayBuffer()),new Uint8Array(await data.b.arrayBuffer()));
  else throw new Error('지원하지 않는 작업입니다.');
  self.postMessage({result});
}catch(error){self.postMessage({error:error.message});}};
