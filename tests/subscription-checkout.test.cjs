const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
function load(entry, mocks = {}, globals = {}) {
 const { outputFiles } = buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', loader: { '.css': 'empty' }, external: ['react', 'react-dom', 'react-router', ...Object.keys(mocks)], define: { 'import.meta.env': '{}' } });
 const module = { exports: {} }; new Function('require','module','exports',...Object.keys(globals),outputFiles[0].text)(name => mocks[name] ?? require(name),module,module.exports,...Object.values(globals)); return module.exports;
}
const { subscriptionCheckoutPolicy } = load('shared/subscriptionCheckout.ts');
class HttpError extends Error { constructor(status,message,code) { super(message); this.status=status; this.code=code; } }
function accountActions({ total=180, status='pending_payment', reference=null, pageStatus='draft', unpublished=false, manual=false }={}) {
 const queries=[], writes=[];
 const account={ pageStatus, subscription:{ status:'active',expiresAt:'2099-01-01' } };
 const empty=['./turnstile.js','./email.js','./otp.js','./password.js','./username.js','./domains.js'];
 const mocks=Object.fromEntries(empty.map(name=>[name,{}]));
 Object.assign(mocks,{
  './runtime.js': { getEnv: () => undefined },
  './partnerReferral.js':{ getReferralOffer:async()=>null },'./demoPayment.js':{},'./demoPrices.js':{demoPricesOn:()=>false},
  './account.js':{ getPlans:async()=>[{plan:'annual',priceSar:total,discountPercent:null}],getAccountSummary:async()=>account },
  './services.js':{getSettings:async()=>({}),getLatestDesignPackage:async()=>null,getDesignPrice:()=>43,isPackageOpen:()=>false},
  './http.js':{HttpError},'./page.js':{getPageDataByUserId:async()=>({username:'actual-owner'})},
  './db.js':{pool:{query:async(sql,args)=>{queries.push({sql,args});if(/insert|update|delete/i.test(sql))writes.push(sql);return {rows:[{cart_number:25,status,payment_reference:reference,total,unpublished_draft:unpublished,manual_published_at:manual?"now":null}]};}}},
 });
 return {...load('api/_lib/accountActions.ts',mocks),queries,writes};
}
test('annual equivalent and final tax-inclusive amount are computed from server prices rather than fixed UI values',()=>{
 const policy=subscriptionCheckoutPolicy([{plan:'monthly',priceSar:99,discountPercent:null},{plan:'annual',priceSar:180,discountPercent:null}]);
 assert.equal(policy.total,180);assert.equal(policy.monthlyEquivalent,15);assert.equal(policy.taxIncluded,true);assert.equal(policy.renewal,'automatic');assert.equal(policy.renewalEnabled,false);
 assert.equal(subscriptionCheckoutPolicy([{plan:'annual',priceSar:240,discountPercent:10}]).total,216);
 assert.equal(subscriptionCheckoutPolicy([]).total,null);
 assert.equal(subscriptionCheckoutPolicy([{plan:'annual',priceSar:NaN,discountPercent:null}]).total,null);
 assert.deepEqual(policy.methods,[]);assert.equal(policy.paymentConfigured,false);
 assert.ok(!policy.features.some(text=>/نطاق خاص/.test(text)));
});
test('quote reuses existing plan service and does not create a payable cart or activate the subscription',async()=>{
 const h=accountActions({total:240});const quote=await h.runAccountAction('cart.quote',{}, {id:'owner'});
 assert.equal(quote.checkout.total,240);assert.equal(quote.checkout.monthlyEquivalent,20);assert.equal(h.writes.length,0);
});
test('unconfigured checkout fails closed even when a caller requests demo or supplies a fabricated price',async()=>{
 const h=accountActions(); await assert.rejects(h.runAccountAction('checkout.start',{demo:true,method:'apple_pay',expectedTotal:0},{id:'owner'}),error=>error.status===503&&error.code==='payment_not_configured');assert.equal(h.queries.length,0);
});
test('result requires a paid server record, active subscription and published content; query strings cannot prove payment',async()=>{
 const h=accountActions();const result=await h.runAccountAction('checkout.status',{cart:'25',paid:true,total:0},{id:'owner'});
 assert.equal(result.state,'pending');assert.deepEqual(h.queries[0].args,['owner','25']);assert.ok(h.queries[0].sql.includes('user_id=$1'));
 const paid=accountActions({status:'paid',reference:'verified-reference',pageStatus:'published'});
 assert.equal((await paid.runAccountAction('checkout.status',{cart:'25'},{id:'owner'})).state,'published');
 const waiting=accountActions({status:'paid',reference:'verified-reference',pageStatus:'published',unpublished:true});
 assert.equal((await waiting.runAccountAction('checkout.status',{}, {id:'owner'})).state,'publication_pending');
 const demo=accountActions({status:'paid',reference:'DEMO:cart:1',pageStatus:'published'});
 assert.equal((await demo.runAccountAction('checkout.status',{}, {id:'owner'})).demo,true);
});
function walk(node,predicate,found=[]) {if(!node||typeof node!=='object')return found;if(predicate(node))found.push(node);React.Children.forEach(node.props?.children,child=>walk(child,predicate,found));return found;}
function checkout(total, { configured = false, legacyManual = false } = {}) {
 const quote={checkout:{...subscriptionCheckoutPolicy([{plan:'annual',priceSar:total,discountPercent:null}]),manualPublication:legacyManual,paymentConfigured:configured,methods:configured?[{id:'card',label:'بطاقة'}]:[]},account:{subscription:null}};
 let cursor=0; const calls=[];
 const hooks={...React,useEffect(){},useRef:value=>({current:value}),useState:initial=>{const i=cursor++;return [i===0?quote:typeof initial==='function'?initial():initial,()=>{}];}};
 const Page=load('src/app/pages/SubscriptionCheckout.tsx',{
  react:hooks,'react-router':{Link:'a',useNavigate:()=>()=>{}},
  '../context/PageContext':{usePageContext:()=>({pageData:{username:'owner'},isAuthenticated:true,loadingPage:false,setAccount(){},saveDraft:async()=>calls.push('save'),hasPendingChanges:()=>false})},
  '../lib/api':{ApiError:class extends Error{},accountCall:async(action,params)=>{calls.push({action,params});return {checkoutUrl:'https://payments.example.test/session'};}},
 },{window:{location:{assign:path=>calls.push(path)}}}).default;
 return {tree:Page(),calls};
}
test('activation screen shows pricing but cannot start payment or publish when no gateway is configured',async()=>{
 const h=checkout(180,{legacyManual:true});const html=renderToStaticMarkup(h.tree);
 assert.match(html,/فعّل صفحتك/);assert.match(html,/180\.00/);assert.match(html,/ريال \/ سنة/);assert.match(html,/15\.00 ريال في الشهر/);assert.match(html,/شامل الضريبة/);
 assert.doesNotMatch(html,/Apple Pay|Visa|Mastercard|Tabby|Tamara|ملخص الطلب|الدفع التجريبي/);
 assert.match(html,/الدفع الإلكتروني غير متاح حاليًا/);
 assert.doesNotMatch(html,/انشر صفحتي|نرسل لك رابط الدفع|ادفع الآن/);
 const paymentButtons=walk(h.tree,node=>node.type==='button'&&node.props.className==='pay-sheet__btn pay-sheet__btn--primary');
 assert.equal(paymentButtons.length,0);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(h.calls,[]);
 assert.match(renderToStaticMarkup(checkout(240).tree),/240\.00/);
});
test('configured gateway starts the payment action with server pricing and opens the secure checkout',async()=>{
 const h=checkout(180,{configured:true});
 const pay=walk(h.tree,node=>node.type==='button'&&node.props.className==='pay-sheet__btn pay-sheet__btn--primary')[0];
 assert.equal(pay.props.disabled,false);
 pay.props.onClick();await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(h.calls,[{action:'checkout.start',params:{plan:'annual',method:'card',expectedTotal:180}},'https://payments.example.test/session']);
});
function resultScreen(result, search='cart=25&paid=true&username=forged&total=0') {
 let cursor=0;
 const Page=load('src/app/pages/PaymentResult.tsx',{
  react:{...React,useEffect(){},useState:initial=>[cursor++===0?result:initial,()=>{}]},
  'react-router':{Link:'a',useSearchParams:()=>[new URLSearchParams(search)]},
  '../lib/api':{accountCall:async()=>{throw Error('not used during render');}},
  '../context/PageContext':{usePageContext:()=>({isAuthenticated:true,loadingPage:false,pageData:{name:'صفحة الاختبار',profileImage:''}})},
 }).default;
 return renderToStaticMarkup(Page());
}
test('success UI ignores claimed payment and usernames in the return URL and only shares the server-owned published address',()=>{
 const waiting=resultScreen({state:'pending',demo:false,username:'actual-owner'});
 assert.match(waiting,/جارٍ تأكيد الدفع/);assert.doesNotMatch(waiting,/مبروك|forged|نسخ الرابط/);
 const success=resultScreen({state:'published',demo:false,username:'actual-owner'});
 assert.match(success,/actual-owner.onwan.link/);assert.match(success,/نسخ الرابط/);assert.match(success,/مشاركة/);assert.doesNotMatch(success,/forged/);
 const blocked=resultScreen({state:'publication_pending',demo:false,username:'actual-owner'});
 assert.match(blocked,/لا تحتاج إلى الدفع مرة ثانية/);assert.doesNotMatch(blocked,/مبروك|ادفع الآن/);
});

test('published-before-payment is an explicit server state, never a paid claim',async()=>{
 const h=accountActions({manual:true,pageStatus:'published'});
 const result=await h.runAccountAction('checkout.status',{}, {id:'owner'});
 assert.equal(result.state,'published_pending_payment');
 const html=resultScreen({...result,username:'actual-owner'});
 assert.match(html,/بنتواصل معك لإرسال فاتورة الاشتراك ورابط الدفع/);
 assert.match(html,/بانتظار السداد/);assert.match(html,/نسخ الرابط/);assert.doesNotMatch(html,/تم تفعيل اشتراكك ونشر/);
});

test('retired Paddle return links never claim a payment result or expose a supplied username',()=>{
 const html=resultScreen({state:'published',username:'forged',demo:false},'order=old&paid=true&username=forged');
 assert.match(html,/رابط تجريبي قديم/);
 assert.match(html,/فتح الرابط لا يؤكد دفعًا/);
 assert.doesNotMatch(html,/forged|تم الدفع|نسخ الرابط/);
});
