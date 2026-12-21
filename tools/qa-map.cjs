const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const fixture = require('./fixtures/sites.cjs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const BASE = 'http://127.0.0.1:4173';
(async () => {
 const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
 const results=[]; const scriptErrors=[];
 const tile = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e5eaf0"/><path d="M0 128h256M128 0v256" stroke="#b8c4d0"/><text x="12" y="70" font-family="sans-serif" font-size="12" fill="#536172">QA · CARTOGRAFÍA SIMULADA</text></svg>')).png().toBuffer();
 async function open({ fixtures=false, geo='none', tileFailure=false, vendorFailure=false, mobile=false }={}) {
  const context = await browser.newContext({ viewport:{width:mobile?390:1440,height:1000}, reducedMotion:'reduce', ...(geo==='authorized'?{geolocation:{latitude:0,longitude:0.1,accuracy:20},permissions:['geolocation']}:{}) });
  const page = await context.newPage(); const requests=[]; const consoleErrors=[];
  page.on('pageerror',e=>scriptErrors.push(e.message)); page.on('console',msg=>{if(msg.type()==='error')consoleErrors.push(msg.text());});
  page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
  await page.route('https://tile.openstreetmap.org/**',route=>tileFailure?route.abort('internetdisconnected'):route.fulfill({status:200,contentType:'image/png',body:tile}));
  if(fixtures)await page.route('**/js/sites-data.js',route=>route.fulfill({contentType:'text/javascript',body:`window.CHANCAY_SITES=${JSON.stringify(fixture)};`}));
  if(vendorFailure)await page.route('**/assets/vendor/leaflet/leaflet.js',route=>route.abort('failed'));
  if(geo==='denied')await context.addInitScript(()=>{window.__geoCalls=0;Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(_ok,error){window.__geoCalls++;error({code:1});}}});});
  if(geo==='timeout')await context.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(_ok,error){error({code:3});}}});});
  if(geo==='unavailable')await context.addInitScript(()=>Object.defineProperty(navigator,'geolocation',{value:undefined}));
  await page.goto(BASE); return {page,context,requests,consoleErrors};
 }
 const actual = await open({geo:'denied'}); let {page}=actual;
 assert.equal(actual.requests.some(r=>/leaflet|tile.openstreetmap/.test(r.url)),false,'Map must stay lazy');
 assert.equal(await page.locator('[data-company-text="ruc"]').innerText(),'20613814702');
 for(const link of await page.locator('[data-company-link="phone"]').all())assert.equal(await link.getAttribute('href'),'tel:+51981317823');
 for(const link of await page.locator('[data-company-link="email"]').all())assert.equal(await link.getAttribute('href'),'mailto:jefecomercial@chancaylogistic.com.pe');
 for(const link of await page.locator('[data-company-link="whatsapp"]').all()){const url=new URL(await link.getAttribute('href'));assert.equal(url.origin+url.pathname,'https://wa.me/51981317823');assert.match(url.searchParams.get('text'),/Chancay Logistic/);}
 /* Solo sedes con ubicación confirmada por Marketing (Ate 1 y 2, Chorrillos 1 y 3); Oquendo oculta hasta confirmarse. */
 const realSites=require('../js/sites-data.js');
 assert.deepEqual(await page.locator('[data-site-card]').evaluateAll(n=>n.map(x=>x.dataset.siteCard)),['ate','chorrillos']);assert.equal(await page.locator('[data-view-site]:disabled').count(),0);assert.equal(/oquendo/i.test(await page.locator('body').innerText()),false,'Oquendo no se publica');assert.equal(await page.locator('.hero-metrics li strong').nth(2).innerText(),'2');
 const routes=await page.locator('#site-list a[href*="google.com/maps/dir"]').evaluateAll(n=>n.map(a=>[a.dataset.locationId,new URL(a.href).searchParams.get('destination'),a.textContent,a.getAttribute('aria-label'),a.target]));
 const expected=realSites.flatMap(site=>(site.locations||[]).map(l=>[l.id,`${l.latitude},${l.longitude}`,`Cómo llegar a ${l.name}`,`Cómo llegar a ${l.name} (${site.name}) en Google Maps (nueva pestaña)`,'_blank']));
 assert.deepEqual(routes,expected);assert.equal(routes.length,4);
 for(const site of realSites)for(const l of site.locations||[]){assert.ok(await page.locator(`[data-site-card="${site.id}"] .location-address`,{hasText:l.address}).count(),`Dirección ${l.name}`);assert.ok(Math.abs(l.latitude)<13&&Math.abs(l.latitude)>11.9&&l.longitude<-76.8&&l.longitude>-77.1,'Coordenadas en Lima');assert.ok(String(l.latitude).split('.')[1].length<=6);}
 await page.locator('#find-nearest').click();await page.waitForFunction(()=>/manualmente/.test(document.querySelector('#geo-status').textContent));assert.match(await page.locator('#geo-status').innerText(),/No autorizaste/);assert.equal(await page.evaluate(()=>window.__geoCalls),1);
 await page.locator('[data-site="chorrillos"]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#site-context h3').innerText(),/Chorrillos/);
 await page.locator('[data-site-inquiry="chorrillos"]').click();assert.equal(await page.locator('#inquiry-site').inputValue(),'chorrillos');assert.match(await page.locator('#site-inquiry-label').innerText(),/Chorrillos/);
 await page.locator('#clear-site-inquiry').click();assert.equal(await page.locator('#inquiry-site').inputValue(),'');
 await page.locator('#load-map').click();await page.waitForFunction(()=>document.querySelector('#map-status').textContent.includes('Mapa disponible'));
 assert.deepEqual(await page.locator('.site-marker').evaluateAll(n=>n.map(x=>x.getAttribute('title')).sort()),['Sede Ate · Ate 1','Sede Ate · Ate 2','Sede Chorrillos · Chorrillos 1 y Chorrillos 3'],'Chorrillos 1 y 3 (29 m) comparten marcador');
 await page.locator('[data-site="chorrillos"]').click();await page.locator('.site-marker[title*="Chorrillos 1 y Chorrillos 3"]').click();
 const popup=await page.locator('.leaflet-popup-content').innerText();assert.match(popup,/Chorrillos 1/);assert.match(popup,/Chorrillos 3/);assert.equal(await page.locator('.leaflet-popup-content a[href*="google.com/maps/dir"]').count(),2);
 assert.equal(await page.locator('.site-marker.is-selected').count(),1);
 /* Coherencia entre sedes: elegir en la lista no abre ventana; pulsar cualquier marcador sí, también en Ate (dos marcadores). */
 await page.locator('#all-sites').click();await page.locator('[data-site="ate"]').click();await page.waitForTimeout(400);assert.equal(await page.locator('.leaflet-popup').count(),0,'Selección desde la lista sin ventana');
 await page.locator('.site-marker[title="Sede Ate · Ate 2"]').click();await page.waitForTimeout(600);assert.match(await page.locator('.leaflet-popup-content').innerText(),/Ate 2/,'La ventana de Ate queda abierta');assert.equal(await page.locator('.site-marker.is-selected').count(),2);
 await page.locator('[data-site="chorrillos"]').click();await page.waitForTimeout(400);assert.equal(await page.locator('.leaflet-popup').count(),0);
 await page.locator('[data-site="ate"]').click();await page.locator('[data-view-site="ate"]').click();await page.waitForTimeout(400);assert.equal(await page.locator('.site-marker.is-selected').count(),2);
 const ateVisible=await page.evaluate(()=>{const m=document.querySelector('#sites-map').getBoundingClientRect();return [...document.querySelectorAll('.site-marker.is-selected')].every(x=>{const r=x.getBoundingClientRect();return r.left>=m.left&&r.right<=m.right&&r.top>=m.top&&r.bottom<=m.bottom;});});assert.ok(ateVisible,'Ate 1 y Ate 2 visibles al seleccionar la sede');
 await page.locator('#sedes').screenshot({path:'docs/qa/screenshots/map-real-ate.png'});
 await page.locator('[data-site="chorrillos"]').click();await page.waitForTimeout(300);await page.locator('#sedes').screenshot({path:'docs/qa/screenshots/map-real-chorrillos.png'});assert.equal(await page.locator('.leaflet-control-attribution').isVisible(),true);
 const initialTileURLs=actual.requests.filter(r=>r.url.includes('tile.openstreetmap')).length;
 await page.locator('[title="Acercar mapa"]').click();await page.waitForFunction(()=>document.querySelector('.leaflet-tile-loaded'));
 await page.locator('#all-sites').click();assert.equal(await page.locator('[data-site][aria-pressed="true"]').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 const actualAxe=await new AxeBuilder({page}).include('#sedes').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 results.push({case:'Datos reales: 4 locales confirmados con dirección y ruta propias, Chorrillos 1 y 3 agrupados, solo sedes confirmadas (Oquendo oculta); lazy load, contactos, teclado, contexto comercial, zoom, atribución y geolocalización denegada',passed:true,axe:actualAxe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),initialTileURLs,consoleErrors:actual.consoleErrors});
 fs.mkdirSync('docs/qa/screenshots',{recursive:true});await page.locator('#sedes').screenshot({path:'docs/qa/screenshots/map-region-qa.png'});await actual.context.close();
 const authorized=await open({fixtures:true,geo:'authorized'});page=authorized.page;
 assert.equal(authorized.requests.some(r=>/leaflet|tile.openstreetmap/.test(r.url)),false);
 await page.locator('#find-nearest').click();await page.waitForFunction(()=>document.querySelector('#geo-status').textContent.includes('línea recta'));
 assert.match(await page.locator('#geo-status').innerText(),/PRUEBA A/);assert.match(await page.locator('#geo-status').innerText(),/11[.,]1 km/);
 await page.waitForSelector('.site-marker');assert.equal(await page.locator('.site-marker').count(),2);
 assert.equal(await page.locator('[data-site="A"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('[data-site-card="A"] a[aria-label*="Google Maps"]').getAttribute('href'),'https://www.google.com/maps/dir/?api=1&destination=0%2C0');
 await page.locator('.site-marker[title*="PRUEBA B"]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('[data-site="B"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('.site-marker.is-selected').getAttribute('title'),fixture[1].name);
 const bounds=await page.evaluate(()=>document.querySelector('.leaflet-popup-content').textContent);assert.match(bounds,/PRUEBA B/);
 await page.locator('#all-sites').click();assert.equal(await page.locator('.site-marker.is-selected').count(),0);
 await page.locator('[data-view-site="A"]').click();assert.equal(await page.locator('#sites-map').evaluate(n=>n===document.activeElement),true);
 assert.equal(authorized.requests.filter(r=>r.method!=='GET').length,0);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 assert.equal(authorized.requests.some(r=>/origin=|latitude=|longitude=/.test(r.url)),false);
 const markerAxe=await new AxeBuilder({page}).include('#sedes').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 results.push({case:'Fixtures exclusivamente QA: ubicación autorizada, distancia Haversine, exclusión de pendientes/ocultos/inválidos/sin fuente, marcadores, teclado, rutas, ajuste de vista y privacidad',passed:true,axe:markerAxe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),consoleErrors:authorized.consoleErrors});
 await page.locator('#sedes').screenshot({path:'docs/qa/screenshots/map-fixtures-NOT-REAL.png'});await authorized.context.close();
 for(const geo of ['denied','timeout','unavailable']) {
  const scenario=await open({fixtures:true,geo});await scenario.page.locator('#find-nearest').click();assert.match(await scenario.page.locator('#geo-status').innerText(),/manualmente/);await scenario.page.locator('[data-site="B"]').click();assert.equal(await scenario.page.locator('[data-site="B"]').getAttribute('aria-pressed'),'true');results.push({case:`Geolocalización ${geo}: selección manual conservada`,passed:true});await scenario.context.close();
 }
 const offline=await open({tileFailure:true,mobile:true});await offline.page.locator('#load-map').click();await offline.page.waitForFunction(()=>!document.querySelector('#map-retry').hidden);assert.match(await offline.page.locator('#map-status').innerText(),/no está disponible/);await offline.page.locator('[data-site="chorrillos"]').click();assert.match(await offline.page.locator('#site-context h3').innerText(),/Chorrillos/);await offline.page.unroute('https://tile.openstreetmap.org/**');await offline.page.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/png',body:tile}));await offline.page.locator('#map-retry').click();await offline.page.waitForFunction(()=>document.querySelector('#map-status').textContent.includes('Mapa disponible'));results.push({case:'Proveedor inaccesible y recuperación; selección manual móvil intacta',passed:true,expectedNetworkConsoleErrors:offline.consoleErrors.length});await offline.context.close();
 const vendor=await open({vendorFailure:true});await vendor.page.locator('#load-map').click();await vendor.page.waitForFunction(()=>document.querySelector('#map-status').textContent.includes('No se pudo'));await vendor.page.unroute('**/assets/vendor/leaflet/leaflet.js');await vendor.page.locator('#load-map').click();await vendor.page.waitForFunction(()=>document.querySelector('#map-status').textContent.includes('Mapa disponible'));results.push({case:'Librería inaccesible y reintento correcto',passed:true,expectedNetworkConsoleErrors:vendor.consoleErrors.length});await vendor.context.close();
 const fileContext=await browser.newContext();const filePage=await fileContext.newPage();await filePage.goto(pathToFileURL(path.resolve('index.html')).href);await filePage.locator('#load-map').click();assert.match(await filePage.locator('#map-status').innerText(),/servidor local/);assert.equal(await filePage.locator('[data-site]').count(),2);results.push({case:'file:// conserva selección y explica localhost sin solicitar teselas',passed:true});await fileContext.close();
 assert.deepEqual(scriptErrors,[]);
 fs.writeFileSync('docs/qa/map-qa-results.json',JSON.stringify({browser:await browser.version(),results,scriptErrors,note:'Proveedor simulado por interceptación de red en QA. Ninguna tesela real de OSM se descarga en pruebas automatizadas. Ninguna coordenada ficticia en el catálogo entregado.'},null,2));
 console.log(JSON.stringify(results,null,2));await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
