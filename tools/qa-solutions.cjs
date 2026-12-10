const {chromium}=require('playwright');
const {AxeBuilder}=require('@axe-core/playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext({reducedMotion:'reduce'});const page=await context.newPage();const errors=[];const requests=[];
 page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173'))requests.push(r.url());});
 await context.route('https://wa.me/**',r=>r.fulfill({body:'QA intercepted'}));
 await page.addInitScript(()=>{window.events=[];document.addEventListener('chancay:commercial',e=>window.events.push(e.detail));});
 await page.goto('http://127.0.0.1:4173');
 assert.equal(await page.locator('[data-solution]').count(),4);assert.equal(await page.locator('.solution-promotion').count(),0);assert.equal(await page.locator('#specific-service-selector').getAttribute('open'),null);
 await page.locator('#message').fill('PRIVATE_QA');
 for(const s of require('../js/solutions-data.js')){
  await page.locator(`[data-solution-quote="${s.id}"]`).click();assert.equal(await page.locator('#solution-id').inputValue(),s.id);assert.equal(await page.locator('#service').inputValue(),s.quoteFormValue);assert.equal(await page.locator('#message').inputValue(),'PRIVATE_QA');
  const url=new URL(await page.locator(`[data-solution-whatsapp="${s.id}"]`).getAttribute('href'));assert.equal(url.pathname,'/51981317823');assert.ok(url.searchParams.get('text').includes(s.inquiry));
 }
 await page.locator('#quote-solution').selectOption('storage');assert.equal(await page.locator('#service').inputValue(),'Almacenes');
 await page.locator('#service').selectOption('Transporte');assert.equal(await page.locator('#solution-id').inputValue(),'');
 await page.locator('.associated-details summary').click();const inputs=page.locator('.associated-details input');for(let i=0;i<4;i++)await inputs.nth(i).uncheck();
 assert.equal(await page.locator('[data-solution-whatsapp="integral-360"]').getAttribute('href'),null);
 await inputs.nth(0).check();await page.locator('[data-solution-quote="integral-360"]').click();assert.equal(JSON.parse(await page.locator('#solution-services').inputValue()).length,1);
 await page.locator('#specific-service-selector summary').first().click();await page.locator('#selector-soluciones').scrollIntoViewIfNeeded();await page.locator('label[for="need-customs-import"]').click();await page.locator('#need-quote').click();assert.equal(await page.locator('#solution-id').inputValue(),'');
 const promise=context.waitForEvent('page');await page.locator('[data-solution-whatsapp="storage"]').click();const popup=await promise;await popup.waitForLoadState();await popup.close();assert.equal(requests.length,1);
 const gates=await page.evaluate(()=>{const c={...CHANCAY_PROMOTIONS[0],active:true,startsAt:'2020-01-01T00:00:00Z',endsAt:'2099-01-01T00:00:00Z',conditions:['QA only'],restrictions:['QA only'],approvalReference:'QA fixture'};return [ChancayCommercialCatalog.campaignActive(c),...[{active:false},{approvalReference:null},{conditions:[]},{restrictions:[]},{startsAt:'2098-01-01T00:00:00Z'},{endsAt:'2021-01-01T00:00:00Z'},{siteIds:['invalid']}].map(x=>ChancayCommercialCatalog.campaignActive({...c,...x}))];});assert.deepEqual(gates,[true,false,false,false,false,false,false,false]);
 const widths=[];fs.mkdirSync('docs/draft-01.3/screenshots',{recursive:true});
 for(const width of [375,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});await page.locator('#soluciones-integradas').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);const axe=await new AxeBuilder({page}).include('#soluciones-integradas').analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);await page.locator('#soluciones-integradas').screenshot({path:`docs/draft-01.3/screenshots/solutions-${width}.png`});widths.push(width);}
 const fixture=await browser.newContext();await fixture.route('**/js/promotions-data.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text())+`;Object.assign(CHANCAY_PROMOTIONS[0],{active:true,startsAt:'2020-01-01T00:00:00Z',endsAt:'2099-01-01T00:00:00Z',conditions:['QA condition'],restrictions:['QA restriction'],approvalReference:'QA ONLY'});`});});const promo=await fixture.newPage();await promo.addInitScript(()=>{window.events=[];document.addEventListener('chancay:commercial',e=>window.events.push(e.detail));});await promo.goto('http://127.0.0.1:4173');assert.equal(await promo.locator('.solution-promotion').count(),1);await promo.locator('.solution-promotion summary').click();assert.ok((await promo.locator('.solution-promotion').innerText()).includes('QA restriction'));assert.ok(await promo.evaluate(()=>events.some(e=>e.eventName==='promotion_clicked')));await promo.evaluate(()=>CHANCAY_PROMOTIONS[0].active=false);await promo.locator('.solution-promotion summary').click();assert.equal(await promo.locator('.solution-promotion').count(),0);await fixture.close();
 const events=await page.evaluate(()=>window.events);for(const name of ['solution_viewed','solution_selected','quote_clicked','whatsapp_clicked','associated_services_selected'])assert.ok(events.some(e=>e.eventName===name));assert.ok(!JSON.stringify(events).includes('PRIVATE_QA'));assert.ok(events.every(e=>e.leadStatus==='unconfirmed'));assert.deepEqual(errors,[]);
 fs.writeFileSync('docs/draft-01.3/solutions-qa-results.json',JSON.stringify({passed:true,widths,errors,events,promotionGates:gates,externalRequests:'One explicit WhatsApp navigation intercepted; no message sent'},null,2));await browser.close();console.log('Solutions QA passed');
})().catch(e=>{console.error(e);process.exit(1)});
