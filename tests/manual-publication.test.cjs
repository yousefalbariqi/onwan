const {test}=require('node:test');const assert=require('node:assert/strict');const {buildSync}=require('esbuild');
function load(entry,mocks){const {outputFiles}=buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:Object.keys(mocks)});const module={exports:{}};new Function('require','module','exports',outputFiles[0].text)(name=>mocks[name]??require(name),module,module.exports);return module.exports;}
class HttpError extends Error{constructor(status,message,code){super(message);this.status=status;this.code=code;}}
test('retired publication rejects old requests without reading or writing account data',async()=>{
 let touched=0;
 const {publishWithManualPayment}=load('api/_lib/manualPublication.ts',{
  './http.js':{HttpError},
  './db.js':{pool:{query:async()=>{touched++;throw Error('database touched');},connect:async()=>{touched++;throw Error('database touched');}}},
 });
 for(const params of [{},{expectedTotal:180},{demo:true,expectedTotal:0}]){
  await assert.rejects(publishWithManualPayment(params,{id:'owner'}),error=>error.status===410&&error.code==='manual_publication_retired');
 }
 assert.equal(touched,0);
});
test('account action rejects retired publication and keeps free-trial and configured-payment entry points',async()=>{
 let writes=0, trials=0;
 const {runAccountAction}=load('api/_lib/accountActions.ts',{
  './http.js':{HttpError},
  './db.js':{pool:{query:async()=>{writes++;throw Error('unexpected database access');},connect:async()=>{writes++;throw Error('unexpected database access');}}},
  './runtime.js':{getEnv:()=>undefined},
  './account.js':{startFreeTrial:async id=>{assert.equal(id,'owner');trials++;},getAccountSummary:async()=>({pageStatus:'published'})},
 });
 await assert.rejects(runAccountAction('checkout.publish',{}, {id:'owner'}),e=>e.status===410&&e.code==='manual_publication_retired');
 assert.equal(writes,0);
 for(const retiredAction of ['paddle.checkout.start','paddle.checkout.status']) {
  await assert.rejects(runAccountAction(retiredAction,{}, {id:'owner'}),e=>e.status===400);
 }
 assert.equal(writes,0);
 assert.deepEqual(await runAccountAction('trial.start',{}, {id:'owner'}),{account:{pageStatus:'published'}});
 assert.equal(trials,1);
 await assert.rejects(runAccountAction('checkout.start',{}, {id:'owner'}),e=>e.status===503&&e.code==='payment_not_configured');
 assert.equal(writes,0);
});
test('staff payment confirmation is idempotent and manual URLs reject unsafe schemes before a database update',async()=>{
 const cart={id:'cart',user_id:'owner',status:'pending_payment',cart_number:24,total:180};let confirmations=0,updates=0;
 const client={query:async sql=>sql.startsWith('select *')?{rows:[cart]}:{rows:[]},release(){}};
 const names=['./pageMutation.js','./runtime.js','./publicCache.js','./page.js','./domains.js'];const mocks=Object.fromEntries(names.map(name=>[name,{}]));
 Object.assign(mocks,{'./http.js':{HttpError},'./db.js':{pool:{connect:async()=>client,query:async()=>{updates++;return{rowCount:1,rows:[{user_id:'owner',cart_number:24}]};}}},'./cartPayment.js':{completeCart:async()=>{confirmations++;cart.status='paid';}},'./admin.js':{requireText:value=>value,audit:async()=>{},getCustomerLabel:async()=> 'owner'},'./services.js':{SETTING_KEYS:[]}});
 const {serviceAdminHandlers:handlers}=load('api/_lib/adminServices.ts',mocks);
 assert.equal(handlers['carts.confirmPayment'].access,'staff');
 const params={id:'cart',reference:'bank-reference'};await handlers['carts.confirmPayment'].run(params,{name:'staff'});
 assert.equal((await handlers['carts.confirmPayment'].run(params,{name:'staff'})).alreadyConfirmed,true);assert.equal(confirmations,1);
 for(const paymentUrl of ['javascript:alert(1)','http://bank.example/pay','https://name:secret@bank.example/pay'])await assert.rejects(handlers['carts.setManualLinks'].run({id:'cart',paymentUrl},{name:'staff'}),error=>error.status===400);
 assert.equal(updates,0);
 await handlers['carts.setManualLinks'].run({id:'cart',paymentUrl:'https://bank.example/pay',invoiceUrl:'https://example.org/invoice'},{name:'staff'});assert.equal(updates,1);
});
