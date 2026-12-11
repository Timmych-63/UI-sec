// Display-only inventory. Never reads file contents, decompresses ZIP entries or executes code.
export type Entry={path:string;size:number|null};
export type Inventory={files:number;excluded:number;totalBytes:number|null;extensions:{extension:string;count:number}[];entries:Entry[]};
const LIMIT=10000;
function validPath(path:string){return path.length>0&&path.length<=512&&!/[\x00-\x1f\x7f\\]/.test(path)&&!path.startsWith('/')&&!/^[A-Za-z]:/.test(path)&&path.split('/').every(s=>s&&s!=='.'&&s!=='..')}
const excluded=(path:string)=>path.split('/').some(s=>['.git','node_modules','.venv','bin','obj','dist','.next','__pycache__'].includes(s.toLowerCase())||s.toLowerCase()==='.env'||s.toLowerCase().startsWith('.env.')||/\.(?:pem|key|pfx)$/i.test(s));
export function summarizeInventory(entries:Entry[]):Inventory{
 if(entries.length>LIMIT)throw Error('Лимит: 10 000 файлов');
 const seen=new Set<string>(),ext=new Map<string,number>(),visible:Entry[]=[];let total=0,unknown=false,hidden=0;
 for(const e of entries){if(!validPath(e.path)||seen.has(e.path)||(e.size!==null&&(!Number.isSafeInteger(e.size)||e.size<0)))throw Error('Некорректный путь или размер');seen.add(e.path);if(excluded(e.path)){hidden++;continue}visible.push(e);if(e.size===null)unknown=true;else total+=e.size;const name=e.path.split('/').pop()!,suffix=name.includes('.')?name.slice(name.lastIndexOf('.')).toLowerCase():'(без расширения)';ext.set(suffix,(ext.get(suffix)??0)+1);}
 return {files:entries.length,excluded:hidden,totalBytes:unknown||!Number.isSafeInteger(total)?null:total,extensions:[...ext].map(([extension,count])=>({extension,count})).sort((a,b)=>b.count-a.count||a.extension.localeCompare(b.extension)),entries:visible.slice(0,200)};
}
export async function inspectZip(file:Blob):Promise<Entry[]>{
 if(file.size<22||file.size>2*1024*1024*1024)throw Error('ZIP вне допустимого размера');
 const tailOffset=Math.max(0,file.size-65557),tail=new DataView(await file.slice(tailOffset).arrayBuffer());let end=-1;
 for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){end=i;break;}
 if(end<0||tail.getUint16(end+4,true)||tail.getUint16(end+6,true))throw Error('Неподдерживаемый ZIP');
 const count=tail.getUint16(end+10,true),length=tail.getUint32(end+12,true),offset=tail.getUint32(end+16,true);
 if(count!==tail.getUint16(end+8,true)||count>LIMIT||length>4*1024*1024||offset+length!==tailOffset+end)throw Error('ZIP64, многотомные или слишком большие каталоги не поддерживаются');
 const data=new DataView(await file.slice(offset,offset+length).arrayBuffer()),entries:Entry[]=[];let pos=0;
 for(let i=0;i<count;i++){if(pos+46>length||data.getUint32(pos,true)!==0x02014b50)throw Error('Повреждён каталог ZIP');const nameLen=data.getUint16(pos+28,true),extra=data.getUint16(pos+30,true),comment=data.getUint16(pos+32,true),size=data.getUint32(pos+24,true);if(pos+46+nameLen+extra+comment>length||size===0xffffffff)throw Error('Некорректная запись ZIP');const name=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(data.buffer,pos+46,nameLen));if(!validPath(name.endsWith('/')?name.slice(0,-1):name))throw Error('Некорректный путь ZIP');if(!name.endsWith('/'))entries.push({path:name,size});pos+=46+nameLen+extra+comment;}
 if(pos!==length)throw Error('Несогласованный каталог ZIP');return entries;
}
