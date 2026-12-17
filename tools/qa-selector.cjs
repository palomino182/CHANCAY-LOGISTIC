const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const catalog = require('../js/services-data.js');
const config = require('../js/config.js');
const OUT = 'docs/draft-01.6';
(async () => {
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context = await browser.newContext({reducedMotion:'reduce'}); const page = await context.newPage();
 const errors=[], external=[], events=[]; const checks=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await context.route('https://wa.me/**',r=>r.fulfill({contentType:'text/plain',body:'QA: navigation intercepted. No WhatsApp request sent.'}));
 context.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173')&&!r.url().startsWith('data:'))external.push(r.url());});
 await page.addInitScript(()=>{window.__commercialEvents=[];document.addEventListener('chancay:commercial',e=>window.__commercialEvents.push(e.detail));});
 await page.goto('http://127.0.0.1:4173/?utm_source=PRIVATE_TEST_DO_NOT_CAPTURE&email=PRIVATE_TEST_DO_NOT_CAPTURE');
 await page.locator('#specific-service-selector').evaluate(n=>n.open=true); await page.locator('#specific-service-selector').evaluate(n=>n.open=true); await page.locator('#selector-soluciones').scrollIntoViewIfNeeded(); await page.waitForSelector('[name="logistics-need"]');
 assert.equal(await page.locator('[name="logistics-need"]').count(),5);
 assert.equal(await page.locator('#need-whatsapp').getAttribute('href'),null);
 assert.equal(await page.locator('#storage-group').isVisible(),false);
 assert.equal(await page.locator('#soluciones-integradas').evaluate(n=>n.nextElementSibling?.id),'soluciones');assert.equal(await page.locator('#soluciones').evaluate(n=>n.nextElementSibling?.id),'specific-service-selector');
 assert.equal(await page.locator('#selector-soluciones').evaluate(n=>n.parentElement.nextElementSibling?.id),'sedes');
 for(const service of catalog.services) {
  await page.locator(`label[for="need-${service.id}"]`).click();
  assert.match(await page.locator('#need-detail-title').innerText(),new RegExp(service.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.equal(await page.locator('#storage-group').isVisible(),service.modalities.length>0);
  if(service.modalities.length){assert.equal(await page.locator('#need-whatsapp').getAttribute('href'),null);continue;}
  const url = new URL(await page.locator('#need-whatsapp').getAttribute('href'));
  assert.equal(url.hostname,'wa.me');assert.equal(url.pathname,'/51981317823');assert.match(url.searchParams.get('text'),new RegExp(service.inquiryText));
 }
 assert.equal(context.pages().length,1);assert.deepEqual(external,[]);
 checks.push('Five services; correct placement; no automatic opening or network on selection');
 await page.locator('label[for="need-warehousing"]').click();
 const ranges={ambient:'Hasta 30 °C','controlled-cold':'15 °C a 25 °C',refrigerated:'2 °C a 8 °C',frozen:'-18 °C a 0 °C','conventional-special':''};
 for(const mode of catalog.storageModalities) {
  await page.locator(`label[for="mode-${mode.id}"]`).click();
  const href=await page.locator('#need-whatsapp').getAttribute('href');const decoded=new URL(href).searchParams.get('text');
  assert.ok(decoded.includes('almacenaje simple / aduanero'));assert.ok(decoded.includes(mode.title));assert.ok(decoded.includes(ranges[mode.id]));assert.ok(decoded.includes('Operaciones y Calidad'));assert.equal(decoded.includes('32 °C'),false);
  assert.equal(decoded,await page.locator('#need-message').textContent());assert.equal(href.includes('%0A'),true);if(ranges[mode.id])assert.equal(href.includes('%C2%B0'),true);
 }
 checks.push('Five storage modalities, complete decoded messages, accents/newlines/degrees, ascending frozen range, no unapproved 32 °C excursion');
 await page.locator('label[for="need-customs-import"]').click();assert.equal(await page.locator('[name="storage-mode"]').count(),0);assert.equal(new URL(await page.locator('#need-whatsapp').getAttribute('href')).searchParams.get('text').includes('Modalidad:'),false);
 await page.locator('label[for="need-warehousing"]').click();assert.equal(await page.locator('[name="storage-mode"]:checked').count(),0);assert.equal(await page.locator('#need-whatsapp').getAttribute('href'),null);
 await page.locator('#need-reset').click();assert.equal(await page.locator('[name="logistics-need"]:checked').count(),0);assert.equal(await page.locator('#need-quote').getAttribute('href'),null);
 await page.locator('#need-customs-import').focus();await page.keyboard.press('Space');await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#need-warehousing').isChecked(),true);
 await page.locator('#mode-ambient').focus();await page.keyboard.press('Space');await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#mode-controlled-cold').isChecked(),true);
 checks.push('Switching categories clears modalities; reset removes stale links; keyboard Space and arrows operate both native radio groups');
 await page.locator('[data-site-inquiry="ate"]').click();await page.locator('#message').fill('PRIVATE_TEST_DO_NOT_CAPTURE');
 await page.locator('#need-quote').click();assert.equal(await page.locator('#service').inputValue(),'Almacenes');assert.equal(await page.locator('#commercial-service-id').inputValue(),'warehousing');assert.equal(await page.locator('#commercial-mode-id').inputValue(),'controlled-cold');assert.equal(await page.locator('#inquiry-site').inputValue(),'ate');assert.equal(await page.locator('#message').inputValue(),'PRIVATE_TEST_DO_NOT_CAPTURE');
 await page.locator('#service').selectOption('Transporte');assert.equal(await page.locator('#commercial-inquiry').isVisible(),false);
 await page.locator('#need-quote').click();await page.locator('[data-service="Transporte"]').click();assert.equal(await page.locator('#commercial-service-id').inputValue(),'');
 await page.locator('#need-quote').click();await page.locator('#name').fill('PRIVATE_TEST_DO_NOT_CAPTURE');await page.locator('#company').fill('Empresa QA');await page.locator('#email').fill('qa@example.com');await page.locator('#phone').fill('999999999');await page.locator('#consent').check();await page.locator('.submit').click();assert.match(await page.locator('#form-status').innerText(),/no han sido enviados/);assert.equal(await page.locator('#commercial-inquiry').isVisible(),false);assert.equal(await page.locator('#commercial-mode-id').inputValue(),'');
 checks.push('Quote preselection and mode context; preserves manual message and selected site; clears stale context via manual form changes, original unit CTA and demo submission');
 const popupPromise=context.waitForEvent('page');await page.locator('#need-whatsapp').click();const popup=await popupPromise;await popup.waitForLoadState();assert.ok(popup.url().startsWith('https://wa.me/51981317823?text='));await popup.close();
 const payloads=await page.evaluate(()=>window.__commercialEvents);events.push(...payloads);
 for(const name of ['service_selected','storage_mode_selected','quote_clicked','whatsapp_clicked'])assert.ok(payloads.some(e=>e.eventName===name));
 assert.equal(payloads.filter(e=>e.eventName==='whatsapp_clicked').length,1);
 for(const e of payloads){assert.equal(e.leadStatus,'unconfirmed');assert.deepEqual(e.utm,{source:null,medium:null,campaign:null,term:null,content:null});assert.equal(e.page.path,'/');assert.equal(JSON.stringify(e).includes('PRIVATE_TEST'),false);}
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.equal(external.length,1);
 checks.push('Explicit WhatsApp click intercepted locally; four anonymous event types, no personal fields/UTM capture, no storage, click is not a confirmed lead');
 const responsive=[];fs.mkdirSync(`${OUT}/screenshots`,{recursive:true});
 for(const width of [375,390,768,1024,1440,1920]){
  await page.setViewportSize({width,height:1000});await page.locator('label[for="need-warehousing"]').click();await page.locator('label[for="mode-refrigerated"]').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const axe=await new AxeBuilder({page}).include('#selector-soluciones').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  responsive.push({width,axeViolations:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});
  await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
  const box=await page.locator('#selector-soluciones').boundingBox();
  await sharp(await page.screenshot({fullPage:true})).extract({left:Math.floor(box.x),top:Math.floor(box.y),width:Math.floor(box.width),height:Math.floor(box.height)}).toFile(`${OUT}/screenshots/selector-${width}.png`);
 }
 await context.close();
 const variantContext=await browser.newContext();const variant=await variantContext.newPage();
 const changed=structuredClone(catalog);changed.services[0].enabled=false;changed.storageModalities[0].enabled=false;
 changed.services.push({...changed.services[2],id:'qa-new-service',title:'Servicio adicional QA',inquiryText:'una consulta QA & especial'});
 await variant.route('**/js/services-data.js',r=>r.fulfill({contentType:'text/javascript',body:`window.CHANCAY_SERVICES=${JSON.stringify(changed)};`}));
 await variant.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:`window.CHANCAY_CONFIG=${JSON.stringify({...config,contact:{...config.contact,whatsapp:{...config.contact.whatsapp,confirmed:false}}})};`}));
 await variant.goto('http://127.0.0.1:4173');await variant.locator('#specific-service-selector').evaluate(n=>n.open=true); await variant.locator('#selector-soluciones').scrollIntoViewIfNeeded();await variant.waitForSelector('[name="logistics-need"]');assert.equal(await variant.locator('#need-customs-import').count(),0);await variant.locator('label[for="need-qa-new-service"]').click();assert.equal(await variant.locator('#need-whatsapp').getAttribute('href'),null);assert.equal(await variant.locator('#need-quote').getAttribute('href'),'#contacto');await variant.locator('label[for="need-warehousing"]').click();assert.equal(await variant.locator('#mode-ambient').count(),0);await variantContext.close();
 checks.push('Catalog extension/disabled service/disabled modality without HTML edits; unconfirmed WhatsApp gate with quote fallback');
 assert.deepEqual(errors,[]);assert.ok(responsive.every(r=>!r.axeViolations.length));
 fs.writeFileSync(`${OUT}/selector-qa-results.json`,JSON.stringify({browser:await browser.version(),checks,responsive,consoleErrors:errors,events,externalNavigation:'Exactly one explicit click, intercepted locally; no message sent or real WhatsApp request'},null,2));
 console.log(JSON.stringify({checks,responsive,errors},null,2));await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
