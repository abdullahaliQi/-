// Local regression checks for report isolation and backup/restore helpers.
const assert=require('assert'), fs=require('fs'), vm=require('vm'), crypto=require('crypto');
const source=fs.readFileSync(require('path').join(__dirname,'../gas/Code.gs'),'utf8');
let locked=false, props={}, files=[], sheets={}, failReport=false;
const lock={waitLock(){assert(!locked);locked=true},tryLock(){if(locked)return false;locked=true;return true},releaseLock(){locked=false}};
const prop={getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v,deleteProperty:k=>delete props[k]};
const ss={getSheetByName(n){return sheets[n]||null},getUrl(){return 'test'},insertSheet(n){return sheets[n]={data:[],getLastRow(){return this.data.length},getRange(r,c,n){const sh=this;return {setNumberFormat(){return this},setValues(v){sh.data=v;return this},getValues(){return sh.data},clearContent(){}}},isSheetHidden(){return false},hideSheet(){}}}};
const folder={getFilesByName(n){return {hasNext:()=>files.some(f=>f.name===n)}},createFile(n,text){const f={name:n,text,getName(){return this.name},setTrashed(){this.trashed=true}};files.push(f);return f},getFiles(){let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]}}};
const ctx={console,Date,JSON,Math,String,Number,Array,Object,RegExp,Error,LockService:{getScriptLock:()=>lock},PropertiesService:{getScriptProperties:()=>prop},Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(_,s)=>Array.from(crypto.createHash('sha256').update(s).digest()),getUuid:()=>crypto.randomUUID(),formatDate:()=> '2027-01-02'},SpreadsheetApp:{getActiveSpreadsheet:()=>ss},DriveApp:{getFolderById:()=>folder},MimeType:{PLAIN_TEXT:'text'},ContentService:{MimeType:{JSON:'json'},createTextOutput(s){return {setMimeType(){return this},getContent(){return s}}}}};
vm.createContext(ctx);vm.runInContext(source.replace('const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";','const SECRET_KEY = "test";'),ctx);
const state={stores:[],orders:[]}, raw=JSON.stringify(state);ss.insertSheet('_SyncStore').data=[[raw]];
// A slow report must not own the business lock; a concurrent save must be possible.
ctx.buildReportsFromSnapshot_=(snapshot,body)=>{assert(!locked);assert.equal(snapshot,raw);const r=JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({token:'test',state:{stores:[],orders:[{id:1}]},revision:ctx.revisionOf(raw)})}}).getContent());assert(r.ok);return ctx.jsonOut({ok:true,revision:body.revision});};
let r=JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({token:'test',action:'reports',revision:ctx.revisionOf(raw)})}}).getContent());assert(r.ok);assert(!locked);assert(!props.REPORT_LEASE);
// Lease prevents concurrent report writers and is released on failure.
props.REPORT_LEASE=JSON.stringify({id:'other',until:Date.now()+100000});let latest=ss.getSheetByName('_SyncStore').data[0][0];
r=JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({token:'test',action:'reports',revision:ctx.revisionOf(latest)})}}).getContent());assert(!r.ok&&r.retryable);delete props.REPORT_LEASE;
ctx.buildReportsFromSnapshot_=()=>{throw Error('simulated report failure')};r=JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({token:'test',action:'reports',revision:ctx.revisionOf(latest)})}}).getContent());assert(!r.ok);assert(!props.REPORT_LEASE);assert(!locked);
props.BACKUP_FOLDER_ID='folder';ctx.backupBusinessSnapshot_(raw);ctx.backupBusinessSnapshot_(raw);assert.equal(files.length,1);const backup=JSON.parse(files[0].text);assert.equal(backup.revision,ctx.revisionOf(raw));assert.deepEqual(backup.state,state);
console.log('Package C: report lock isolation, concurrent save, lease, failure cleanup, daily backup passed');
