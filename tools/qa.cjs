const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context = await browser.newContext(); const page = await context.newPage(); const errors=[]; const external=[];
 page.on('pageerror',error=>errors.push(error.message)); page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status());});
 page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173')&&!r.url().startsWith('data:'))external.push(r.url());});
 const results=[]; fs.mkdirSync('docs/qa/screenshots',{recursive:true});
 for(const width of [375,390,768,1024,1440,1920]) {
  await page.setViewportSize({width,height:1000}); await page.goto('http://127.0.0.1:4173');
  await page.locator('#specific-service-selector').evaluate(n=>n.open=true); await page.locator('#selector-soluciones').scrollIntoViewIfNeeded(); await page.waitForSelector('[name="logistics-need"]');
  for (const image of await page.locator('img').all()) { await image.scrollIntoViewIfNeeded(); await image.evaluate(node=>node.decode()); }
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(250);
  const layout=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),h1:document.querySelectorAll('h1').length,anchors:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.querySelector(a.getAttribute('href'))).map(a=>a.href)}));
  assert.equal(layout.scrollWidth,width,'Horizontal overflow'); assert.equal(layout.broken.length,0,'Broken images'); assert.equal(layout.anchors.length,0,'Missing anchors'); assert.equal(layout.h1,1);
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  results.push({...layout,axeViolations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});
  await page.screenshot({path:`docs/qa/screenshots/${width}.png`,fullPage:true});
 }
 await page.setViewportSize({width:390,height:844}); await page.goto('http://127.0.0.1:4173');
 await page.locator('.menu-toggle').click(); assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'true'); await page.keyboard.press('Escape'); assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
 await page.locator('[data-service="Transporte"]').click();assert.equal(await page.locator('#service').inputValue(),'Transporte');
 await page.locator('.submit').click();assert.equal(await page.locator('[aria-invalid="true"]').count(),5);
 await page.locator('#name').fill('Prueba local');await page.locator('#company').fill('Empresa de prueba');await page.locator('#email').fill('no-valido');await page.locator('#phone').fill('abc');await page.locator('#consent').check();await page.locator('.submit').click();assert.equal(await page.locator('[aria-invalid="true"]').count(),2);
 await page.locator('#email').fill('prueba@example.com');await page.locator('#phone').fill('999999999');await page.locator('.submit').click();assert.match(await page.locator('#form-status').innerText(),/Tu solicitud está lista/);assert.equal(await page.locator('#name').inputValue(),'');
 assert.equal(await page.locator('[data-site="oquendo"]').count(),0,'Solo sedes confirmadas');for(const key of ['chorrillos','ate']){await page.locator(`[data-site="${key}"]`).click();assert.equal(await page.locator(`[data-site="${key}"]`).getAttribute('aria-pressed'),'true');}
 await page.locator('#transporte summary').click();assert.equal(await page.locator('#transporte details').getAttribute('open'),'');
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 fs.writeFileSync('docs/qa/qa-results.json',JSON.stringify({date:'2026-12-16',browser:await browser.version(),results,errors,externalRequests:external,interactions:'Passed: mobile menu / Escape, service preselection, required fields, email and phone errors, consent, demo confirmation and reset, 3 sites, details, reduced motion'},null,2));
 await browser.close(); console.log(JSON.stringify(results,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
