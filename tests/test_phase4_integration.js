const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const path = require('path').join(__dirname, '..', 'gas', 'Code.gs');

class Range {
  constructor(sheet, row, col, rows=1, cols=1) { Object.assign(this, {sheet,row,col,rows,cols}); }
  getValues() {
    const out=[];
    for(let r=0;r<this.rows;r++) {
      const line=[];
      for(let c=0;c<this.cols;c++) line.push(this.sheet.data[this.row-1+r]?.[this.col-1+c] ?? '');
      out.push(line);
    }
    return out;
  }
  setValues(values) {
    for(let r=0;r<values.length;r++) {
      const rr=this.row-1+r; this.sheet.data[rr] ||= [];
      for(let c=0;c<values[r].length;c++) this.sheet.data[rr][this.col-1+c]=values[r][c];
    }
    return this;
  }
  setValue(v) { this.sheet.data[this.row-1] ||= []; this.sheet.data[this.row-1][this.col-1]=v; return this; }
  clearContent() { for(let r=0;r<this.rows;r++) for(let c=0;c<this.cols;c++){this.sheet.data[this.row-1+r] ||= [];this.sheet.data[this.row-1+r][this.col-1+c]='';} return this; }
  merge(){return this;} setNumberFormat(){return this;} setBackground(){return this;} setFontColor(){return this;}
  setFontWeight(){return this;} setHorizontalAlignment(){return this;} setVerticalAlignment(){return this;}
  setFontFamily(){return this;} setFontSize(){return this;} setBorder(){return this;} setWrap(){return this;}
}
class Sheet {
  constructor(name, data=[]) { this.name=name; this.data=data; this.hidden=false; this.maxRows=1000; this.widths={}; }
  getName(){return this.name;} setName(n){this.name=n;return this;}
  getLastRow(){let n=this.data.length;while(n&&(this.data[n-1]||[]).every(v=>v===''||v==null))n--;return n;}
  getLastColumn(){return Math.max(1,...this.data.map(r=>r.length));}
  getMaxRows(){return this.maxRows;}
  insertRowsAfter(_after, count){this.maxRows+=count;return this;}
  getRange(r,c,n=1,m=1){return new Range(this,r,c,n,m);}
  appendRow(row){this.data.push(row.slice());return this;}
  clear(){this.data=[];return this;} clearConditionalFormatRules(){return this;}
  setRightToLeft(){return this;} isSheetHidden(){return this.hidden;} hideSheet(){this.hidden=true;return this;}
  setRowHeight(){return this;} setFrozenRows(){return this;} autoResizeColumn(){return this;}
  getColumnWidth(c){return this.widths[c]||100;} setColumnWidth(c,w){this.widths[c]=w;return this;}
  setConditionalFormatRules(){return this;}
}
class Spreadsheet {
  constructor(id='central') { this.id=id; this.sheets={}; this.first=this.insertSheet('Sheet1'); }
  getId(){return this.id;} getUrl(){return 'https://docs.google.com/spreadsheets/d/'+this.id+'/edit';}
  getSheetByName(n){return this.sheets[n]||null;}
  getSheets(){return Object.values(this.sheets);}
  insertSheet(n, _index) { if(this.sheets[n]) return this.sheets[n]; return this.sheets[n]=new Sheet(n,[]); }
  setSpreadsheetTimeZone(){return this;} setActiveSheet(){return this;} moveActiveSheet(){return this;}
}
const properties={}; const cache=new Map(); const files=new Map(); let fileCounter=0;
const Utilities={
  DigestAlgorithm:{SHA_256:'sha256'}, Charset:{UTF_8:'utf8'},
  computeDigest(_a,v){return Array.from(crypto.createHash('sha256').update(Buffer.isBuffer(v)?v:String(v),'utf8').digest());},
  computeHmacSha256Signature(v,k){return Array.from(crypto.createHmac('sha256',Buffer.from(k)).update(Buffer.from(v)).digest());},
  newBlob(v){return {getBytes(){return Array.from(Buffer.from(String(v),'utf8'));}};},
  base64EncodeWebSafe(v){return Buffer.from(v.map(x=>x<0?x+256:x)).toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');},
  getUuid(){return crypto.randomUUID();}
};
const CacheService={getScriptCache(){return {get(k){const x=cache.get(k);return x&&x.expires>Date.now()?x.value:null;},put(k,v,ttl){cache.set(k,{value:v,expires:Date.now()+ttl*1000});},remove(k){cache.delete(k);}};}};
const ContentService={MimeType:{JSON:'JSON'},createTextOutput(s){return {body:s,setMimeType(){return this;},getContent(){return this.body;}};}};
const SpreadsheetApp={
  BorderStyle:{SOLID:'SOLID'},
  getActiveSpreadsheet(){return central;},
  create(name){const ss=new Spreadsheet('report_'+(++fileCounter));ss.name=name;files.set(ss.id,ss);return ss;},
  openById(id){if(!files.has(id))throw Error('Missing file '+id);return files.get(id);},
  newConditionalFormatRule(){
    const b={whenTextEqualTo(){return b;},setBackground(){return b;},setFontColor(){return b;},setRanges(){return b;},build(){return {};}}; return b;
  }
};
const ctx={Utilities,CacheService,ContentService,PropertiesService:{getScriptProperties(){return {getProperty(k){return properties[k]||null;},setProperty(k,v){properties[k]=v;}};}},SpreadsheetApp,
  LockService:{getScriptLock(){return {waitLock(){},releaseLock(){}};}},Date,JSON,Math,String,Number,Array,Object,RegExp,Error,console};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path,'utf8').replace('const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";', 'const SECRET_KEY = "phase4-admin-test-token";'),ctx);
const central=new Spreadsheet();
const state={
  stores:[{id:'st_A',name:'Store A',deleted:false},{id:'st_B',name:'Store B',deleted:false},{id:'st_C',name:'Archived Store',deleted:true}],
  orders:[
    {id:'ord_A',storeId:'st_A',customer:'Customer A',item:'Item A',status:'تم التثبيت',qty:2,productId:'prod_A',stockDeducted:true,stockDeductedQty:2,stockDeductedProductId:'prod_A',total:1000},
    {id:'ord_B',storeId:'st_B',customer:'Customer B',item:'Item B',status:'بانتظار التأكيد',qty:1,total:20}
  ],
  followUps:[{id:'inq_A',storeId:'st_A',name:'Inquiry A',product:'Item A',createdAt:Date.now()},{id:'inq_B',storeId:'st_B',name:'Private B',product:'Secret',createdAt:Date.now()}],
  products:[{id:'prod_A',storeId:'st_A',name:'Item A',price:500,cost:200,stock:3,minStock:1},{id:'prod_B',storeId:'st_B',name:'Secret B',price:900,cost:400,stock:9,minStock:1}]
};
central.sheets['_SyncStore']=new Sheet('_SyncStore',[[JSON.stringify(state)]]);
const initialCentralRevision = ctx.revisionOf(JSON.stringify(state));
const staleAdminSnapshot = JSON.parse(JSON.stringify(state));
staleAdminSnapshot.orders[0].notes = 'تعديل قديم من لوحة الإدارة';
function parse(res){return JSON.parse(res.getContent());}
function assert(ok,msg){if(!ok)throw Error(msg);}
function call(body){return parse(ctx.doPost({postData:{contents:JSON.stringify(body)}}));}
function adminCall(body){return parse(ctx.doPost({postData:{contents:JSON.stringify({token:'phase4-admin-test-token',...body})}}));}

// Accounts: create two unique accounts using the current hash profile.
let r=adminCall({action:'storeAccounts.save',storeId:'st_A',username:'store.owner',password:'StrongPass!123',active:true}); assert(r.ok,'create A account');
r=adminCall({action:'storeAccounts.save',storeId:'st_B',username:'store.other',password:'OtherPass!456',active:true}); assert(r.ok,'create B account');
const accountsSheet = central.getSheetByName('_StoreAccounts');
let accountRows = accountsSheet.getRange(2,1,2,11).getValues();
assert(accountRows[0][6] === 'pbkdf2-hmac-sha256-v3-120000','new accounts use the current hash profile');

// Simulate a v2 account (10k rounds) and a v1 account (120k rounds) created by
// either historical server/template. Both must remain usable after deployment.
accountRows[0][6] = 'pbkdf2-hmac-sha256-v2-10000';
accountRows[0][5] = ctx.hashStorePasswordWithRounds_('StrongPass!123', accountRows[0][4], 10000);
accountRows[1][6] = 'pbkdf2-hmac-sha256-v1';
accountRows[1][5] = ctx.hashStorePasswordWithRounds_('OtherPass!456', accountRows[1][4], 120000);
accountsSheet.getRange(2,1,2,11).setValues(accountRows);

// Missing pepper must fail closed instead of silently rotating the key and
// making all existing hashes unverifiable.
const originalPepper = properties.STORE_PASSWORD_PEPPER;
delete properties.STORE_PASSWORD_PEPPER;
let pepperMissingError = false;
try { ctx.storePasswordPepper_(); } catch (err) { pepperMissingError = /STORE_PASSWORD_PEPPER/.test(String(err)); }
assert(pepperMissingError,'missing pepper is detected when account hashes already exist');
properties.STORE_PASSWORD_PEPPER = originalPepper;

// Login with the v2 account; a successful login migrates its hash to v3.
r=call({action:'storePortal.login',username:'store.owner',password:'StrongPass!123'}); assert(r.ok&&r.sessionToken,'login A legacy v2 account');
accountRows = accountsSheet.getRange(2,1,2,11).getValues();
assert(accountRows[0][6] === 'pbkdf2-hmac-sha256-v3-120000','v2 hash upgraded after successful login');

// The v1 120k format remains compatible; migration updates its version label.
const legacyV1Login = call({action:'storePortal.login',username:'store.other',password:'OtherPass!456'});
assert(legacyV1Login.ok&&legacyV1Login.sessionToken,'login B legacy v1 account');
accountRows = accountsSheet.getRange(2,1,2,11).getValues();
assert(accountRows[1][6] === 'pbkdf2-hmac-sha256-v3-120000','v1 hash version migrated after successful login');

// Login and scope: only A data may be present in the returned snapshot.
r=call({action:'storePortal.login',username:'store.owner',password:'StrongPass!123'}); assert(r.ok&&r.sessionToken,'login A');
const token=r.sessionToken, d=r.dashboard;
assert(d.orders.length===1&&d.orders[0].id==='ord_A','order tenant isolation');
assert(d.inquiries.length===1&&d.inquiries[0].id==='inq_A','inquiry tenant isolation');
assert(d.inventory.length===1&&d.inventory[0].id==='prod_A','inventory tenant isolation');
assert(!JSON.stringify(d).includes('cost')&&!JSON.stringify(d).includes('Secret B'),'financial or cross-store data leaked');

// Cross-store reads/writes are rejected.
r=call({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_B',status:'تم التوصيل'}); assert(!r.ok,'cross-store order mutation rejected');
r=call({action:'storePortal.updateStock',sessionToken:token,productId:'prod_B',stock:100}); assert(!r.ok,'cross-store product mutation rejected');
r=call({action:'storePortal.updateInquiryStatus',sessionToken:token,inquiryId:'inq_B',status:'مغلق'}); assert(!r.ok,'cross-store inquiry mutation rejected');

// A corrupt cross-tenant product reference must not alter the other store's stock.
let live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
live.orders.push({id:'bad_link',storeId:'st_A',status:'تم التثبيت',qty:1,productId:'prod_B',stockDeducted:true,stockDeductedQty:1,stockDeductedProductId:'prod_B'});
central.sheets['_SyncStore'].data=[[JSON.stringify(live)]];
r=call({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'bad_link',status:'راجع'});
assert(!r.ok&&/لا يتبع متجرك/.test(r.error),'cross-store product reference rejected');
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
assert(live.products.find(p=>p.id==='prod_B').stock===9,'foreign inventory unchanged');

// Normal order transition: returned restores and reactivation reserves exactly once.
r=call({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_A',status:'راجع'}); assert(r.ok,'return own order');
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
assert(live.products.find(p=>p.id==='prod_A').stock===5&&!live.orders.find(o=>o.id==='ord_A').stockDeducted,'stock restored on return');
r=call({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_A',status:'تم التثبيت'}); assert(r.ok,'reactivate own order');
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
assert(live.products.find(p=>p.id==='prod_A').stock===3&&live.orders.find(o=>o.id==='ord_A').stockDeducted,'stock reserved on reactivation');

// Idempotent duplicate status requests must not change inventory or revision.
const before=JSON.parse(central.sheets['_SyncStore'].data[0][0]).products.find(p=>p.id==='prod_A').stock;
r=call({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_A',status:'تم التثبيت'}); assert(r.ok,'repeat status request returns success');
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]); assert(live.products.find(p=>p.id==='prod_A').stock===before,'repeat status is idempotent');

// Inquiry status, direct stock update, invalid status and invalid quantity.
r=call({action:'storePortal.updateInquiryStatus',sessionToken:token,inquiryId:'inq_A',status:'تم التواصل'}); assert(r.ok,'inquiry update');
r=call({action:'storePortal.updateInquiryStatus',sessionToken:token,inquiryId:'inq_A',status:'غير مسموح'}); assert(!r.ok,'invalid inquiry status rejected');
r=call({action:'storePortal.updateStock',sessionToken:token,productId:'prod_A',stock:17}); assert(r.ok,'stock update');
r=call({action:'storePortal.updateStock',sessionToken:token,productId:'prod_A',stock:-2}); assert(!r.ok,'negative stock rejected');
r=call({action:'storePortal.updateStock',sessionToken:token,productId:'prod_A',stock:2.5}); assert(!r.ok,'fractional stock rejected');

// A stale admin browser must be rejected rather than overwrite a newer portal write.
r=adminCall({state:staleAdminSnapshot,revision:initialCentralRevision});
assert(!r.ok && r.conflict,'stale admin revision rejected after portal update');
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
assert(live.products.find(p=>p.id==='prod_A').stock===17,'portal stock remains after stale admin push is rejected');
assert(live.orders.find(o=>o.id==='ord_A').status==='تم التثبيت','portal order status remains after stale admin push is rejected');

// Report file provisioning and store-scoped report content.
live=JSON.parse(central.sheets['_SyncStore'].data[0][0]);
let rr=ctx.syncStoreReportFiles_(central,live,ctx.revisionOf(JSON.stringify(live)));
assert(rr.created===2&&rr.failed===0,'two report files provisioned, archived store skipped: '+JSON.stringify(rr));
const registry=central.sheets['_StoreFiles'];
assert(registry.getLastRow()===3,'registry has exactly two active stores');
const reportRows=registry.getRange(2,1,2,9).getValues();
const aRecord=reportRows.find(row=>row[0]==='st_A'); const bRecord=reportRows.find(row=>row[0]==='st_B');
assert(aRecord&&bRecord,'registry contains both report ids');
const reportA=files.get(aRecord[2]), reportB=files.get(bRecord[2]);
assert(reportA&&reportB,'report spreadsheets open');
assert(reportA.getSheetByName('الطلبات').getRange(2,1,1,16).getValues()[0][0]==='ord_A','Store A report has own order');
assert(reportB.getSheetByName('الطلبات').getRange(2,1,1,16).getValues()[0][0]==='ord_B','Store B report has own order');
assert(reportA.getSheetByName('المخزون').getRange(2,1,1,8).getValues()[0][1]==='Item A','Store A inventory filtered');
assert(reportB.getSheetByName('المخزون').getRange(2,1,1,8).getValues()[0][1]==='Secret B','Store B inventory filtered');

// Portal save updates central data, then its store report snapshot.
r=ctx.syncOneStoreReportAfterPortalChange_(central,live,live.stores[0],ctx.revisionOf(JSON.stringify(live)));
assert(r.ok,'single-store report sync after portal write');
assert(reportA.getSheetByName('الطلبات').getRange(2,1,1,16).getValues()[0][14]==='تم التثبيت','portal order status reflected in its report');
assert(reportA.getSheetByName('المخزون').getRange(2,1,1,8).getValues()[0][4]===17,'portal stock reflected in its report');
assert(reportA.getSheetByName('الاستفسارات').getRange(2,1,1,8).getValues()[0][6]==='تم التواصل','portal inquiry status reflected in its report');

// Deactivation invalidates existing sessions, and wrong credentials are rejected.
r=adminCall({action:'storeAccounts.toggle',storeId:'st_A',active:false}); assert(r.ok,'deactivate A account');
r=call({action:'storePortal.dashboard',sessionToken:token}); assert(!r.ok&&r.auth===false,'deactivation invalidates session');
r=call({action:'storePortal.login',username:'store.owner',password:'wrong'}); assert(!r.ok,'wrong password rejected');
for (let i=0;i<10;i++) call({action:'storePortal.login',username:'unknown.user.'+i,password:'WrongPass!123'});
r=call({action:'storePortal.login',username:'unknown.user.final',password:'WrongPass!123'});
assert(!r.ok&&/حالياً/.test(r.error),'unknown usernames are rate-limited across the portal');

console.log('PHASE 4 INTEGRATION TESTS PASSED');
console.log('- Account authentication, legacy hash compatibility, and automatic hash migration');
console.log('- Missing pepper fails closed; unknown-username scans are rate-limited');
console.log('- Cross-tenant reads/writes rejected, including corrupt cross-store product references');
console.log('- Order stock restore/reserve/idempotence and quantity validation');
console.log('- Inquiry status and inventory mutation validation');
console.log('- Per-store Google Sheets provisioning and report-row filtering');
console.log('- Portal writes survive stale admin pushes and conflict checks prevent overwrites');
console.log('- Portal changes are reflected in the matching store report only');
console.log('- Account deactivation invalidates active sessions');
