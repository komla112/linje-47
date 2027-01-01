const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {mkdirSync,readFileSync,writeFileSync} = require('node:fs');
const {join} = require('node:path');

const adb = process.env.BILGUIDE_ADB || (process.env.ANDROID_HOME ? join(process.env.ANDROID_HOME,'platform-tools','adb') : 'adb');
const serial = process.env.BILGUIDE_ANDROID_TEST_SERIAL;
if (!/^emulator-\d+$/.test(serial ?? '')) throw Error('Sett BILGUIDE_ANDROID_TEST_SERIAL til Bilkjøpsguidens testemulator.');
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
const waitButton = /resource-id="android:id\/aerr_wait"/;
function pickerXml(){
  const result = run('shell','uiautomator','dump','/sdcard/bilguide-kjopsflyt-ui.xml');
  if (result.includes('ERROR')) throw Error(result);
  return run('shell','cat','/sdcard/bilguide-kjopsflyt-ui.xml');
}
function tapPickerNode(xml,pattern){
  const node = xml.match(/<node\b[^>]+>/g)?.find(item=>pattern.test(item));
  const bounds = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (!bounds) return false;
  run('shell','input','tap',String(Math.round((+bounds[1]+ +bounds[3])/2)),String(Math.round((+bounds[2]+ +bounds[4])/2)));
  return true;
}
async function filePicker(pattern){
  return retry('Androids filvelger viser ikke '+pattern,()=>{
    const xml = pickerXml();
    if (xml.includes('text="System UI') && tapPickerNode(xml,waitButton)) return false;
    return tapPickerNode(xml,pattern);
  },16);
}
(async()=>{
  assert.equal(run('emu','avd','name').split(/\s/)[0],avd);
  await retry('Android-emulatoren har ikke fullført oppstarten',()=>run('shell','getprop','sys.boot_completed')==='1',120);
  console.log('Android-testenheten er klar.');
  run('shell','am','force-stop','com.android.documentsui');
  if (!process.argv.includes('--installed')) run('install','-r','mobile/android/app/build/outputs/apk/debug/app-debug.apk');
  run('shell','am','force-stop','no.bilkjopsguide.app');
  let socket;
  let forwarded = false;
  let message = 0;
  function js(expression,timeout = 10000){
    return new Promise((resolve,reject)=>{
      const client = socket;
      const id = ++message;
      const receive = event=>{
        const response = JSON.parse(event.data);
        if (response.id!==id) return;
        clearTimeout(timer);
        client.removeEventListener('message',receive);
        if (response.error || response.result.exceptionDetails) {
          reject(Error(JSON.stringify(response.error || response.result.exceptionDetails)));
        } else {
          resolve(response.result.result.value);
        }
      };
      const timer = setTimeout(()=>{
        client.removeEventListener('message',receive);
        reject(Error('WebView svarte ikke'));
      },timeout);
      client.addEventListener('message',receive);
      client.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}));
    });
  }
  async function connect(){
    assert.match(run('shell','am','start','-n','no.bilkjopsguide.app/.MainActivity'),/no\.bilkjopsguide\.app/);
    const pid=await retry('Fant ikke Bilkjøpsguiden',()=>run('shell','pidof','no.bilkjopsguide.app'));
    if (forwarded) {
      run('forward','--remove','tcp:'+port);
      forwarded = false;
    }
    run('forward','--no-rebind','tcp:'+port,'localabstract:webview_devtools_remote_'+pid);
    forwarded = true;
    await retry('Fant ikke en aktiv WebView i Bilkjøpsguiden',async()=>{
      const response = await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)});
      const target = (await response.json()).find(item=>item.type==='page' && item.url.includes('appassets'));
      if (!target) return false;
      socket = new WebSocket(target.webSocketDebuggerUrl);
      try {
        await new Promise((resolve,reject)=>{
          const timer = setTimeout(()=>reject(Error('WebView åpnet ikke testforbindelsen')),3000);
          socket.addEventListener('open',()=>{ clearTimeout(timer); resolve(); },{once:true});
          socket.addEventListener('error',()=>{ clearTimeout(timer); reject(Error('WebView avviste testforbindelsen')); },{once:true});
        });
        if (await js('location.hostname === "appassets.androidplatform.net"',3000)) return true;
        socket.close();
        return false;
      } catch (error) {
        socket.close();
        throw error;
      }
    },100);
    console.log('Bilkjøpsguidens WebView er klar.');
  }
  try{
    await connect();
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
    const pickerOnTop=()=>/topResumedActivity=.*documentsui\//i.test(run('shell','dumpsys','activity','activities'));
    const stagedBackupExists=()=>run('shell','run-as','no.bilkjopsguide.app','ls','cache').includes('pending-journey-export.json');
    async function openBackupPanel(){
      if (!await js('document.querySelector("#backup-panel")?.open')) await click('#backup-panel summary');
    }
    async function dismissBackupPicker(){
      await retry('Androids filvelger ble ikke lukket',()=>{
        if (!pickerOnTop()) return true;
        const window = run('shell','dumpsys','window');
        if (/mCurrentFocus=.*Application Not Responding: com\.android\.systemui/.test(window)) {
          tapPickerNode(pickerXml(),waitButton);
        } else {
          run('shell','input','keyevent','KEYCODE_BACK');
        }
        return false;
      });
    }
    async function verifyBackupExportCleared(){
      await retry('Avbrutt eksport holdt på den midlertidige kopien',()=>!stagedBackupExists());
      console.log('Avbrutt eksport ryddet den midlertidige filen.');
    }
    async function exportBackup(includePrivate){
      await openBackupPanel();
      if (await js('document.querySelector("#backup-private").checked')!==includePrivate) await click('#backup-private');
      await tap('backup-export');
      await retry('Androids filvelger åpnet ikke for eksport',pickerOnTop);
      await dismissBackupPicker();
      await verifyBackupExportCleared();
      await tap('backup-export');
      await filePicker(/class="android\.widget\.EditText"/i);
      const fileName = 'bilguide-qa-'+Date.now()+'.json';
      run('shell','input','keycombination','113','29');
      run('shell','input','text',fileName);
      if (/mInputShown=true/.test(run('shell','dumpsys','input_method'))) run('shell','input','keyevent','KEYCODE_BACK');
      await filePicker(/text="(SAVE|Lagre)"/i);
      await retry('Sikkerhetskopi ble ikke lagret',async()=>/Sikkerhetskopien er lagret/.test(await txt('#toast')));
      const exported = JSON.parse(run('shell','cat','/sdcard/Download/'+fileName));
      assert.equal(Object.hasOwn(exported,'searchProgress'),false,'Påbegynt søk følger bare biljakten i appen');
      return {fileName,exported};
    }
    async function importBackup(fileName,{fromEmpty=false} = {}){
      if (fromEmpty) await click('.empty-import');
      else {
        await openBackupPanel();
        await click('#backup-panel [data-do=backup-import]');
      }
      await filePicker(new RegExp('text="'+fileName.replace('.','\\.')+'"','i'));
      await retry('Sikkerhetskopi ble ikke importert',async()=>/Kopien er lagt til/.test(await txt('#toast')));
    }
    async function verifyBackup(){
      const query = 'Android QA '+Date.now();
      const savedRow = 'Array.from(document.querySelectorAll(".saved-searches li")).find(row=>'+
        'row.querySelector("[data-do=open-search]").textContent.trim().split(" · ")[0]==='+JSON.stringify(query)+')';
      await js('document.querySelector("#home-search").requestSubmit()');
      await set('#query',query);
      await tap('save-search');
      await ready('[data-do=save-search][aria-pressed=true]');
      await tab('saved');
      await tap('saved-section','searches');
      assert.equal(await js('Boolean('+savedRow+')'),true);
      console.log('Prøvesøket er lagret på testemulatoren.');
      let fileName;
      try {
        const backup = await exportBackup(false);
        fileName = backup.fileName;
        assert.ok(backup.exported.searches.some(item=>new URLSearchParams(item.query).get('q')===query));
        for (const field of ['notes','quotes','archives']) assert.equal(Object.hasOwn(backup.exported,field),false);
        await js('('+savedRow+').querySelector("[data-do=remove-search]").click()');
        assert.equal(await js('Boolean('+savedRow+')'),false);
        await importBackup(fileName);
        assert.equal(await js('Boolean('+savedRow+')'),true,'Lagret søk mangler etter import');
        console.log('Androids filvelger: avbrudd, eksport uten private opplysninger og gjenoppretting av lagret søk OK');
      } finally {
        if (await js('Boolean('+savedRow+')')) await js('('+savedRow+').querySelector("[data-do=remove-search]").click()');
        if (fileName) run('shell','rm','-f','/sdcard/Download/'+fileName);
      }
    }
    async function verifyBackupAfterProcessDeath(){
      await tab('saved');
      await openBackupPanel();
      await tap('backup-export');
      await retry('Androids filvelger åpnet ikke for eksport',pickerOnTop);
      const pid = run('shell','pidof','no.bilkjopsguide.app');
      assert.match(pid,/^\d+$/);
      socket.close();
      run('shell','run-as','no.bilkjopsguide.app','kill','-9',pid);
      await retry('Android viste ikke filvelgeren etter at appen ble stoppet',pickerOnTop);
      assert.ok(stagedBackupExists(),'Den pågående eksporten mistet filen mens filvelgeren fortsatt var åpen');
      await dismissBackupPicker();
      await connect();
      await ready('#home-search');
      assert.notEqual(run('shell','pidof','no.bilkjopsguide.app'),pid,'Appen skulle ha blitt startet på nytt');
      await verifyBackupExportCleared();
      await tab('saved');
      const {fileName} = await exportBackup(false);
      run('shell','rm','-f','/sdcard/Download/'+fileName);
      console.log('Android kunne avbryte og ta en ny sikkerhetskopi etter at app-prosessen ble gjenskapt.');
    }
    async function verifySeven(){
      run('shell','am','start','-a','android.intent.action.SEND','-t','text/plain',
        '--es','android.intent.extra.TEXT','https://www.volvocars.com/no/cars/ex30-electric/',
        '-n','no.bilkjopsguide.app/.MainActivity');
      await ready('#sheet[open]');
      assert.match(await txt('#sheet'),/Finn bilen fra lenken.*Volvo EX30/s);
      await click('#sheet [data-do=search-incoming],#sheet [data-do=detail]');
      console.log('Androids delingsmeny: ACTION_SEND åpnet riktig modellforslag.');
      await js(readFileSync(join(__dirname,'journey-seven.js'),'utf8'));
      const results = await js('window.bilGuideVerifySeven()',45000);
      for (const result of results) console.log(result+' OK');
    }
    async function verifySearchResume(){
      const resumeSearch = async ()=>{
        if (await count('[data-do=resume-search]')) await tap('resume-search');
        else await tab('search');
      };
      await js('document.querySelector("#home-search").requestSubmit()');
      const textSize = ()=>js('parseInt(document.documentElement.style.getPropertyValue("--text-size"),10)');
      const systemText = await textSize();
      assert.ok(systemText>=50 && systemText<=400,'Android sendte ikke systemets tekststørrelse');
      const originalScale = run('shell','settings','get','system','font_scale');
      const trialScale = systemText >= 150 ? '1.0' : '2.0';
      try {
        run('shell','settings','put','system','font_scale',trialScale);
        await retry('Appen tilpasset seg ikke Androids endrede tekststørrelse',async()=>{
          const changed = await textSize();
          return trialScale === '2.0' ? changed >= 150 : changed < 150;
        });
      } finally {
        if (originalScale==='null') run('shell','settings','delete','system','font_scale');
        else run('shell','settings','put','system','font_scale',originalScale);
      }
      await retry('Appen fikk ikke tilbake Androids opprinnelige tekststørrelse',async()=>await textSize()===systemText);
      console.log('Appen fulgte endringen av tekststørrelse i Android.');
      await js('window.bilGuideTextSize("200")');
      const accessibleNav = await js(`(() => {
        const tabs = Array.from(document.querySelectorAll('#nav button'));
        return tabs.length === 4 && tabs.every(button => {
          const bounds = button.getBoundingClientRect();
          const label = document.createRange();
          label.selectNodeContents(button.lastElementChild);
          const lines = Array.from(label.getClientRects());
          return bounds.width >= 44 && bounds.height >= 44 && bounds.bottom <= innerHeight + 1 &&
            lines.length > 0 && lines.every(line => line.left >= bounds.left - 1 && line.right <= bounds.right + 1 &&
              line.top >= bounds.top - 1 && line.bottom <= bounds.bottom + 1);
        });
      })()`);
      assert.ok(accessibleNav,'Bunnmenyens tekst eller trykkflater ble avkortet ved 200 % tekst');
      await tap('filters');
      assert.ok(await js('document.querySelector("#apply-filters").getBoundingClientRect().bottom<=innerHeight'),
        'Filterknappen forsvant med 200 % tekst');
      await tap('close');
      await js(`window.bilGuideTextSize("${systemText}")`);
      await set('#query','Audi');
      await tap('filters');
      await click('#filter-extra summary');
      await set('#filter-form [name=show]','variants');
      await tap('close');
      assert.equal(await count('[data-do=remove-filter][data-id=show]'),0);
      await tab('home');
      await resumeSearch();
      await tap('filters');
      assert.equal(await js('document.querySelector("#filter-form [name=show]").value'),'variants');
      await click('#apply-filters');
      const firstPage = await count('#result-cards .compact-main');
      await tap('more');
      const loaded = await count('#result-cards .compact-main');
      assert.ok(loaded>firstPage,'Testen trenger Audi-varianter på mer enn én side');
      const scrollBox = '(document.querySelector("#search-pane") || document.scrollingElement)';
      await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      assert.equal(await js(`${scrollBox}.scrollTop=320; ${scrollBox}.scrollTop`),320);
      await new Promise(resolve=>setTimeout(resolve,400));
      assert.ok(Math.abs(await js(`${scrollBox}.scrollTop`)-320)<25,'Trefflisten flyttet seg før omstart');

      socket.close();
      run('shell','am','force-stop','no.bilkjopsguide.app');
      await connect();
      await ready('#home-search');
      await resumeSearch();
      assert.equal(await js('document.querySelector("#query").value'),'Audi');
      await ready('[data-do=remove-filter][data-id=show]');
      assert.equal(await count('#result-cards .compact-main'),loaded,'Appen mistet innlastede treff ved omstart');
      assert.ok(Math.abs(await js(`${scrollBox}.scrollTop`)-320)<25,'Rulleposisjonen ble borte ved omstart');
      await tab('search');
      assert.equal(await js(`${scrollBox}.scrollTop`),0);
      await ready('[data-do=remove-filter][data-id=show]');
      console.log('Filterkladd, gjenopptak etter tvangsstopp og aktiv Finn bil-fane OK');
    }
    async function verifySearchAccessibility(){
      await js('document.querySelector("#home-search").requestSubmit()');
      await tap('result-layout','list');
      await set('#query','Volvo EX30');
      await tap('filters');
      await click('#filter-extra summary');
      await set('#filter-form [name=show]','variants');
      await click('#apply-filters');
      await ready('#result-cards .compact-main');
      const labels = await retry('Fant ikke variant og pris i Androids tilgjengelighetstre',()=>{
        const xml = pickerXml();
        const visible = [...new Set([...xml.matchAll(/(?:content-desc|text)="(Volvo EX30 · [^"]+ · [^"]+ kr[^"]*)"/g)]
          .map(match=>match[1]))];
        return visible.length>=2 ? visible : null;
      },5);
      assert.notEqual(labels[0],labels[1]);
      const stable = await js(`(() => {
        const button = document.querySelector('#result-cards [data-do=favorite]');
        button.focus({preventScroll:true});
        button.click();
        const kept = button.isConnected && document.activeElement === button;
        button.click();
        return kept;
      })()`);
      assert.ok(stable,'Lagring flyttet fokus vekk fra bilen');
      console.log('Androids tilgjengelighetstre skiller to varianter og viser pris. Fokus ble beholdt ved lagring.');
    }
    await ready('#home-search');
    assert.ok(await js('document.querySelector(".brand-lockup").decode().then(()=>true)'),
      'Appen skal laste den innebygde logoen');
    console.log('Oversikten og logoen er synlige.');
    if (process.argv.includes('--search-resume-only')) { await verifySearchResume(); return; }
    if (process.argv.includes('--accessibility-only')) { await verifySearchAccessibility(); return; }
    if (process.argv.includes('--journey-seven-only')) { await verifySeven(); return; }
    if (process.argv.includes('--backup-only')) { await verifyBackup(); return; }
    if (process.argv.includes('--backup-process-restart')) { await verifyBackupAfterProcessDeath(); return; }
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    screenshot('01-oversikt');
    await tap('buyer');
    await set('#buyer-form [name=price]','400000');
    await click('#buyer-form button[type=submit]');
    assert.match(await txt('#matches'),/Innenfor budsjettet/);
    console.log('Bilvelger OK');
    await tab('home');
    await js('document.querySelector("#home-search").requestSubmit()');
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
    await set('#query','Volvo EX30');
    await click('#result-cards .compact-main');
    await tap('variants');
    await tap('choose-variant',wanted[0]);
    const volvo=wanted[0];
    if(await count('main [data-do="compare-toggle"][aria-pressed="false"]')) await click('main [data-do="compare-toggle"][aria-pressed="false"]');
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
    await click('#compare-all summary');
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
    const costOrder = ()=>js('Array.from(document.querySelectorAll("#cost-form [data-cost-id]"),box=>box.dataset.costId)');
    const comparedOrder = await costOrder();
    assert.match(await txt('.cost-primary-numbers'),/Eierkostnad per måned[\s\S]*Ut av konto per måned i starten[\s\S]*Betales ved kjøp/);
    assert.equal(await js('document.querySelector("#cost-result details").open'),false);
    screenshot('03-eierkostnad');
    await click('#cost-result details summary');
    assert.match(await txt('.scenario-grid'),/Gunstig.*Forventet.*Forsiktig/s);
    await tap('cost-adjust');
    await set('#cost-form [name=years]','7');
    await tab('saved');
    await tap('saved-section','searches');
    assert.match(await txt('.saved-searches'),/Kia EV3/);
    await tab('compare');
    assert.equal(await js('document.querySelector("#cost-form [name=years]").value'),'7');
    assert.match(await txt('#cost-period'),/7 år/);
    await tab('home');
    await tap('resume-draft');
    assert.deepEqual(await costOrder(),comparedOrder,'Bilene fikk ny rekkefølge da kladden ble åpnet fra forsiden');
    await tab('compare');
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
    const oldFixtures = await js(String.raw`Array.from(document.querySelectorAll('.quote-card')).filter(card=>{
      const dealer = card.querySelector('h2').textContent;
      const price = card.querySelector('.quote-total').textContent.replace(/\D/g,'');
      return /^Bilguide QA [AB] \d{6}$/.test(dealer) ||
        (/^Test \d{6}$/.test(dealer) && price==='333123') ||
        (/^Sentrum QA \d{6}$/.test(dealer) && price==='359000') ||
        (/^Vest QA \d{6}$/.test(dealer) && price==='356000');
    }).map(card=>card.querySelector('[data-do=edit-quote]').dataset.quote)`);
    for (const quote of oldFixtures) {
      await click('[data-do=edit-quote][data-quote="'+quote+'"]');
      await tap('ask-remove-quote',volvo);
      await tap('remove-quote',volvo);
    }
    const runId = Date.now().toString().slice(-6);
    const dealerTag = 'Bilguide QA A '+runId;
    for(const [dealer,price] of [[dealerTag,'333123'],['Bilguide QA B '+runId,'350000']]){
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
    const {fileName,exported} = await exportBackup(true);
    assert.ok(exported.quotes[volvo].some(quote=>quote.dealer===dealerTag));
    await tap('info');
    await tap('clear');
    await tap('confirm-clear');
    await tap('back');
    assert.equal(await count('.saved-content [data-do=quotes]'),0);
    await importBackup(fileName,{fromEmpty:true});
    run('shell','rm','-f','/sdcard/Download/'+fileName);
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
    await verifySeven();
  } finally {
    socket?.close();
    if (forwarded) {
      try { run('forward','--remove','tcp:'+port); }
      catch (error) { if (!error.stderr?.toString().includes('not found')) throw error; }
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
