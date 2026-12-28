const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {mkdirSync,writeFileSync} = require('node:fs');
const {join} = require('node:path');

const adb = process.env.BILGUIDE_ADB || (process.env.ANDROID_HOME ? join(process.env.ANDROID_HOME,'platform-tools','adb') : 'adb');
const serial = process.env.BILGUIDE_ANDROID_TEST_SERIAL;
if (!/^emulator-\d+$/.test(serial ?? '')) throw Error('Sett BILGUIDE_ANDROID_TEST_SERIAL til Bilkjøpsguides testemulator.');
const avd = process.env.BILGUIDE_ANDROID_TEST_AVD || 'Bilguide_API36';
const port = '9239';
const output = process.env.BILGUIDE_QA_DIR || 'mobile/generated/qa';
mkdirSync(output,{recursive:true});
const run=(...args)=>execFileSync(adb,['-s',serial,...args],{timeout:30000}).toString('utf8').trim();
const screenshot=name=>writeFileSync(join(output,'android-'+name+'.png'),
  execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:12000,maxBuffer:12*1024*1024}));
const retry=async(label,fn,tries=28)=>{
  let last;
  for(let i=0;i<tries;i++){
    try{const value=await fn();if(value)return value;}catch(error){last=error;}
    await new Promise(r=>setTimeout(r,350));
  }
  throw Error(label,{cause:last});
};
async function filePicker(pattern){
  return retry('Androids filvelger viser ikke '+pattern,()=>{
    run('shell','uiautomator','dump','/sdcard/bilguide-kjopsflyt-ui.xml');
    const xml=run('shell','cat','/sdcard/bilguide-kjopsflyt-ui.xml');
    const waiting = xml.includes('text="System UI') && xml.includes('resource-id="android:id/aerr_wait"');
    const node=xml.match(/<node\b[^>]+>/g)?.find(item=>waiting
      ? item.includes('resource-id="android:id/aerr_wait"') : pattern.test(item));
    const bounds=node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if(!bounds)return false;
    run('shell','input','tap',String(Math.round((+bounds[1]+ +bounds[3])/2)),String(Math.round((+bounds[2]+ +bounds[4])/2)));
    return !waiting;
  },16);
}
(async()=>{
  assert.equal(run('emu','avd','name').split(/\s/)[0],avd);
  await retry('Android-emulatoren har ikke fullført oppstarten',()=>run('shell','getprop','sys.boot_completed')==='1',120);
  run('shell','am','force-stop','com.android.documentsui');
  if (!process.argv.includes('--installed')) run('install','-r','mobile/android/app/build/outputs/apk/debug/app-debug.apk');
  run('shell','am','force-stop','no.bilkjopsguide.app');
  let socket;
  async function connect(){
    assert.match(run('shell','am','start','-W','-n','no.bilkjopsguide.app/.MainActivity'),/Activity: no\.bilkjopsguide\.app/);
    const pid=await retry('Fant ikke Bilkjøpsguide',()=>run('shell','pidof','no.bilkjopsguide.app'));
    run('forward','tcp:'+port,'localabstract:webview_devtools_remote_'+pid);
    const target=await retry('Fant ikke appens WebView',async()=>(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.url.includes('appassets')));
    socket=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true}); });
  }
  try{
    await connect();
    let message=0;
    async function js(expression){
      return new Promise((resolve,reject)=>{
        const id=++message;
        const timer=setTimeout(()=>reject(Error('WebView svarte ikke')),10000);
        const receive=event=>{
          const response=JSON.parse(event.data);
          if(response.id!==id)return;
          clearTimeout(timer);socket.removeEventListener('message',receive);
          if(response.error||response.result.exceptionDetails)reject(Error(JSON.stringify(response.error||response.result.exceptionDetails)));
          else resolve(response.result.result.value);
        };
        socket.addEventListener('message',receive);
        socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}));
      });
    }
    const ready=selector=>retry(selector,()=>js('Boolean(document.querySelector('+JSON.stringify(selector)+')?.getClientRects().length)'));
    const click=async selector=>{await ready(selector);await js('document.querySelector('+JSON.stringify(selector)+').click()');};
    const tap=(action,id)=>click('[data-do="'+action+'"]'+(id?'[data-id="'+id+'"]':''));
    const tab=id=>click('#nav [data-id="'+id+'"]');
    const set=async (selector,value)=>{
      await ready(selector);
      await js('(()=>{const n=document.querySelector('+JSON.stringify(selector)+');n.value='+JSON.stringify(value)+
        ';n.dispatchEvent(new Event("input",{bubbles:true})); n.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
    };
    const txt=selector=>js('document.querySelector('+JSON.stringify(selector)+').innerText');
    const count=selector=>js('document.querySelectorAll('+JSON.stringify(selector)+').length');
    await ready('#home-search');
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    screenshot('01-oversikt');
    await tap('buyer');
    await set('#buyer-form [name=price]','400000');
    await click('#buyer-form button[type=submit]');
    assert.match(await txt('#matches'),/Innenfor budsjettet/);
    console.log('Bilvelger OK');
    await tab('search');
    await tap('filters');
    const before=await txt('#apply-filters');
    assert.ok(await js('document.querySelector("#apply-filters").getBoundingClientRect().bottom < innerHeight'));
    await set('#filter-form [name=price]','200000');
    assert.notEqual(await txt('#apply-filters'),before);
    await tap('reset-filters');
    assert.equal(await txt('#apply-filters'),before);
    await set('#filter-form [name=price]','1');
    await click('#apply-filters');
    await tap('relax-filter','price');
    assert.ok(await count('#result-cards .compact-car')>0);
    await tap('remove-filter','price');
    await set('#query','Volov EX30');
    await tap('suggestion','Volvo EX30');
    await click('#result-cards [data-do=detail]');
    await tap('variants');
    await tap('choose-variant','volvo-ex30-p5-long-range-plus');
    await ready('[data-do="cost"][data-id="volvo-ex30-p5-long-range-plus"]');
    const wanted=['volvo-ex30-p5-long-range-plus','kia-ev3-air-standard-range','tesla-model-y-bakhjulsdrift'];
    await tab('compare');
    await js('Array.from(document.querySelectorAll(".compare-picks [data-do=compare-toggle]")).map(e=>e.dataset.id)').then(async existing=>{
      for(const id of existing.filter(id=>!wanted.includes(id)))await tap('compare-toggle',id);
    });
    await tab('search');
    if (await js('document.querySelector("main").dataset.view==="detail"')) await tap('back');
    const selectCompare=async (query,id)=>{
      await set('#query',query);
      await click('#result-cards [data-do="detail"][data-id="'+id+'"]');
      await ready('main[data-view=detail]');
      const selector='main [data-do="compare-toggle"][aria-pressed="false"]';
      if(await count(selector))await click(selector);
      return id;
    };
    const volvo=await selectCompare('Volvo EX30 P5 Long Range Plus',wanted[0]);
    if(await count('.detail-icons [data-do="favorite"][aria-pressed="false"]'))await click('.detail-icons [data-do="favorite"]');
    await tap('back');
    await set('#query','Kia EV3');
    if (await count('[data-do=save-search][aria-pressed=false]')) await tap('save-search');
    const kia=await selectCompare('Kia EV3',wanted[1]);
    await tap('back');
    const tesla=await selectCompare('Tesla Model Y',wanted[2]);
    console.log('Filtre, søk og variantvalg OK');
    await tab('compare');
    assert.deepEqual((await js('Array.from(document.querySelectorAll(".compare-picks [data-do=detail]")).map(e=>e.dataset.id)')).sort(),[volvo,kia,tesla].sort());
    await ready('#compare-highlights-title');
    screenshot('02-sammenligning');
    await click('#compare-specs summary');
    const all=await count('.compare-metric');
    await click('#only-differences');
    assert.ok(await count('.compare-metric')<all);
    await tap('compare-section','garage');
    await set('#garage-form [name=length]','445');
    await click('#garage-form button[type=submit]');
    assert.match(await txt('#garage-result'),/klaring|for lite/);
    await tap('compare-section','winter');
    assert.equal(await count('section[aria-label="Vintertest"] h2'),3);
    await tap('cost');
    assert.equal(await count('#cost-result article'),3);
    assert.match(await txt('.scenario-grid'),/Gunstig.*Forventet.*Forsiktig/s);
    screenshot('03-eierkostnad');
    await tap('cost-adjust');
    await set('#cost-form [name=years]','7');
    await tab('saved');
    await tap('saved-section','searches');
    assert.match(await txt('.saved-searches'),/Kia EV3/);
    await tab('compare');
    assert.equal(await js('document.querySelector("#cost-form [name=years]").value'),'7');
    assert.match(await txt('#cost-period'),/7 år/);
    await click('#cost-form button[type=submit]');
    assert.match(await txt('#cost-announcement'),/lagret/);
    console.log('Sammenligning, garasje, vinter og kostnadsutkast OK');
    await tab('saved');
    await tap('saved-section','cars');
    await tap('drive',volvo);
    await set('#drive-form [name=note]','Prøv barnevogn i butikk.');
    await click('#drive-form button[type=submit]');
    await tap('drive',volvo);
    await tap('quotes',volvo);
    const dealerTag = 'Test '+Date.now().toString().slice(-6);
    for(const [dealer,price] of [[dealerTag,'333123'],['Vest','350000']]){
      await click('[data-do=edit-quote]:not([data-quote])');
      await set('[name=dealer]',dealer);
      await set('#quote-form [name=price]',price);
      await click('#quote-form summary');
      await set('#quote-form [name=tires]','included');
      await click('#quote-form button[type=submit]');
    }
    assert.match(await txt('.quote-grid'),new RegExp(dealerTag));
    screenshot('04-tilbud');
    await tap('cost',volvo);
    await tap('cost-adjust');
    await set('#cost-form [name=years]','8');
    socket.close();
    run('shell','am','force-stop','no.bilkjopsguide.app');
    await connect();
    await tap('resume-draft');
    assert.equal(await js('document.querySelector("#cost-form [name=years]").value'),'8');
    console.log('Kladd besto etter omstart');
    run('shell','am','start','-a','android.intent.action.VIEW','-d',
      'https://bilkjopsguiden.no/biler/'+volvo+'/','-n','no.bilkjopsguide.app/.MainActivity');
    await ready('main[data-view=detail]');
    assert.match(await txt('.detail-title'),/EX30/);
    await js('window.bilGuideRoute("https://bilkjopsguiden.no/sammenlign/?biler='+volvo+','+kia+'")');
    assert.equal(await txt('h1'),'Delt sammenligning');
    await tap('leave-shared');
    assert.equal(await count('.compare-picks li'),3);
    console.log('Lagret, tilbud og notater OK');
    await tab('search');
    await tap('back');
    await set('#query','Volvo');
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    await js('window.scrollTo(0,400)');
    const scroll = await js('window.scrollY');
    assert.ok(scroll>50);
    await tab('home');
    await ready('.resume-choice');
    await tab('search');
    assert.ok(Math.abs((await js('window.scrollY'))-scroll)<25);
    await tab('saved');
    await click('#backup-panel summary');
    await click('#backup-private');
    await tap('backup-export');
    await filePicker(/class="android\.widget\.EditText"[^>]+text="[^"]*"|text="Bilkjopsguide-sikkerhetskopi\.json"[^>]+class="android\.widget\.EditText"/i);
    const fileName = 'bilguide-qa-'+Date.now()+'.json';
    run('shell','input','keycombination','113','29');
    run('shell','input','text',fileName);
    run('shell','input','keyevent','KEYCODE_BACK');
    await filePicker(/text="(SAVE|Lagre)"/i);
    await retry('Sikkerhetskopi ble ikke lagret',async()=>/Sikkerhetskopien er lagret/.test(await txt('#toast')));
    const exported = JSON.parse(run('shell','cat','/sdcard/Download/'+fileName));
    assert.ok(exported.quotes[volvo].some(quote=>quote.dealer===dealerTag));
    await tap('info');
    await tap('clear');
    await tap('confirm-clear');
    await tap('back');
    assert.equal(await count('.saved-content [data-do=quotes]'),0);
    await click('#backup-panel summary');
    await tap('backup-import');
    await filePicker(new RegExp('text="'+fileName.replace('.','\\.')+'"','i'));
    await retry('Sikkerhetskopi ble ikke importert',async()=>/Kopien er lagt til/.test(await txt('#toast')));
    await tap('quotes',volvo);
    assert.match(await txt('.quote-grid'),new RegExp(dealerTag));
    await tap('back');
    await tap('drive',volvo);
    assert.equal(await js('document.querySelector("#drive-form textarea").value'),'Prøv barnevogn i butikk.');
    await tap('reminder',volvo);
    run('shell','pm','grant','no.bilkjopsguide.app','android.permission.POST_NOTIFICATIONS');
    await click('#reminder-form button[type=submit]');
    await retry('Påminnelsen ble ikke planlagt',async()=>/Påminnelsen er satt/.test(await txt('#toast')));
    assert.match(run('shell','run-as','no.bilkjopsguide.app','cat','shared_prefs/reminders.xml'),/drive\.volvo-ex30/);
    await tap('reminder',volvo);
    await tap('cancel-reminder');
    await retry('Påminnelsen ble ikke fjernet fra Android',()=>
      !/drive\.volvo-ex30/.test(run('shell','run-as','no.bilkjopsguide.app','cat','shared_prefs/reminders.xml')));
    console.log('Android API 36: Bilvelger, søkeforslag, filtre, variantbytte, tre biler, garasje og vinter, eierkostnad, fanebytte, lagrede søk, eget tilbud og systemets filvelger besto.');
  }finally{socket?.close();run('forward','--remove','tcp:'+port);}
})().catch(e=>{console.error(e);process.exitCode=1;});
