const fs = require('fs'); const vm = require('vm'); const crypto = require('crypto');
class Range {
  constructor(sheet,row,col,rows=1,cols=1){Object.assign(this,{sheet,row,col,rows,cols});}
  getValues(){const a=[];for(let r=0;r<this.rows;r++){const line=[];for(let c=0;c<this.cols;c++)line.push(this.sheet.data[this.row-1+r]?.[this.col-1+c]??'');a.push(line);}return a;}
  setValues(values){for(let r=0;r<values.length;r++){const rr=this.row-1+r;this.sheet.data[rr] ||= [];for(let c=0;c<values[r].length;c++)this.sheet.data[rr][this.col-1+c]=values[r][c];}return this;}
  setValue(v){this.sheet.data[this.row-1] ||= [];this.sheet.data[this.row-1][this.col-1]=v;return this;}
  clearContent(){for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++){this.sheet.data[this.row-1+r] ||= [];this.sheet.data[this.row-1+r][this.col-1+c]='';}return this;}
  setNumberFormat(){return this;} setBackground(){return this;} setFontColor(){return this;} setFontWeight(){return this;} setHorizontalAlignment(){return this;}
}
class Sheet {
  constructor(name,data=[]){this.name=name;this.data=data;this.hidden=false;}
  getLastRow(){let n=this.data.length;while(n&&(this.data[n-1]||[]).every(v=>v===''||v==null))n--;return n;}
  getLastColumn(){return Math.max(1,...this.data.map(r=>r.length));}
  getRange(r,c,n=1,m=1){return new Range(this,r,c,n,m);} appendRow(row){this.data.push(row.slice());return this;}
  setRightToLeft(){} isSheetHidden(){return this.hidden;} hideSheet(){this.hidden=true;}
}
class Spreadsheet {constructor(){this.sheets={};}getSheetByName(n){return this.sheets[n]||null;}insertSheet(n){return this.sheets[n]=new Sheet(n,[]);}}
const props={},cache=new Map();
const Utilities={
 DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},
 computeDigest(_a,v){return Array.from(crypto.createHash('sha256').update(Buffer.isBuffer(v)?v:String(v),'utf8').digest());},
 computeHmacSha256Signature(v,k){return Array.from(crypto.createHmac('sha256',Buffer.from(k)).update(Buffer.from(v)).digest());},
 newBlob(v){return {getBytes(){return Array.from(Buffer.from(String(v),'utf8'));}};},
 base64EncodeWebSafe(v){return Buffer.from(v.map(x=>x<0?x+256:x)).toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');}, getUuid(){return crypto.randomUUID();}
};
const CacheService={getScriptCache(){return {get(k){const x=cache.get(k);return x&&x.expires>Date.now()?x.value:null;},put(k,v,ttl){cache.set(k,{value:v,expires:Date.now()+ttl*1000});},remove(k){cache.delete(k);}};}};
const ctx={Utilities,CacheService,ContentService:{MimeType:{JSON:'JSON'},createTextOutput(s){return {body:s,setMimeType(){return this;},getContent(){return this.body;}};}},PropertiesService:{getScriptProperties(){return {getProperty(k){return props[k]||null;},setProperty(k,v){props[k]=v;}};}},SpreadsheetApp:{},Date,JSON,Math,String,Number,Array,Object,RegExp,Error,console};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'gas', 'Code.gs'),'utf8'),ctx);
const ss=new Spreadsheet();
ctx.SpreadsheetApp.getActiveSpreadsheet = () => ss;
const state={stores:[{id:'st_A',name:'Store A',deleted:false},{id:'st_B',name:'Store B',deleted:false}],orders:[
{id:'ord_A',storeId:'st_A',customer:'Customer A',item:'Item A',status:'تم التثبيت',qty:2,productId:'prod_A',stockDeducted:true,stockDeductedQty:2,stockDeductedProductId:'prod_A',total:1000},
{id:'ord_B',storeId:'st_B',customer:'Customer B',item:'Item B',status:'بانتظار التأكيد',qty:1,total:20}],
followUps:[{id:'inq_A',storeId:'st_A',name:'Inquiry A',product:'Item A',createdAt:Date.now()}],
products:[{id:'prod_A',storeId:'st_A',name:'Item A',price:500,stock:3,minStock:1},{id:'prod_B',storeId:'st_B',name:'Secret B',price:900,stock:9,minStock:1}]};
ss.sheets['_SyncStore']=new Sheet('_SyncStore',[[JSON.stringify(state)]]);
function parse(res){return JSON.parse(res.getContent());}
let r=parse(ctx.handleStoreAccountAction_({action:'storeAccounts.save',storeId:'st_A',username:'store.owner',password:'StrongPass!123',active:true},ss));if(!r.ok)throw Error('account create failed '+JSON.stringify(r));
r=parse(ctx.handleStoreAccountAction_({action:'storeAccounts.save',storeId:'st_B',username:'store.other',password:'OtherPass!456',active:true},ss));if(!r.ok)throw Error('account B create failed');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.login',username:'store.owner',password:'StrongPass!123'},ss));if(!r.ok||!r.sessionToken)throw Error('login failed '+JSON.stringify(r));const token=r.sessionToken;
if(r.dashboard.orders.length!==1||r.dashboard.orders[0].id!=='ord_A')throw Error('cross-store data leaked in login snapshot');
if(r.dashboard.inventory.some(p=>p.id==='prod_B'||p.name==='Secret B'))throw Error('cross-store inventory leak');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.dashboard',sessionToken:token},ss));if(!r.ok||r.orders.length!==1)throw Error('dashboard with session failed');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_B',status:'تم التوصيل'},ss));if(r.ok||!String(r.error).includes('غير موجود'))throw Error('cross-store order update not rejected');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_A',status:'راجع'},ss));if(!r.ok)throw Error('own order status update failed '+JSON.stringify(r));
let saved=JSON.parse(ss.sheets['_SyncStore'].data[0][0]);if(saved.orders[0].status!=='راجع'||saved.products[0].stock!==5||saved.orders[0].stockDeducted!==false)throw Error('return transition did not restore stock');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.updateOrderStatus',sessionToken:token,orderId:'ord_A',status:'تم التثبيت'},ss));if(!r.ok)throw Error('order reactivation failed '+JSON.stringify(r));
saved=JSON.parse(ss.sheets['_SyncStore'].data[0][0]);if(saved.products[0].stock!==3||saved.orders[0].stockDeducted!==true)throw Error('order status transition did not deduct stock');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.updateInquiryStatus',sessionToken:token,inquiryId:'inq_A',status:'تم التواصل'},ss));if(!r.ok)throw Error('inquiry update failed '+JSON.stringify(r));
r=parse(ctx.handleStorePortalAction_({action:'storePortal.updateStock',sessionToken:token,productId:'prod_A',stock:17},ss));if(!r.ok)throw Error('stock update failed '+JSON.stringify(r));
saved=JSON.parse(ss.sheets['_SyncStore'].data[0][0]);if(saved.products[0].stock!==17)throw Error('stock value not saved');
r=parse(ctx.handleStoreAccountAction_({action:'storeAccounts.toggle',storeId:'st_A',active:false},ss));if(!r.ok)throw Error('account deactivate failed');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.dashboard',sessionToken:token},ss));if(r.ok)throw Error('session survived account deactivation');
r=parse(ctx.handleStorePortalAction_({action:'storePortal.login',username:'store.owner',password:'wrong'},ss));if(r.ok)throw Error('wrong password accepted');
console.log('Phase 3 backend mock tests passed: login/session, store isolation, cross-store write rejection, order status, stock restore/deduct, inquiry state, stock update, account deactivation invalidation, wrong-password rejection.');
