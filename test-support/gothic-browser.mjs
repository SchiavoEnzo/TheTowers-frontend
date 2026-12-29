// Optional browser verification. See DESIGN_SYSTEM.md; no production data or AI calls.
import assert from 'node:assert/strict';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installFixtures, agentId, campaignId } from './gothic-fixtures.mjs';
const toolsRoot=process.env.UI_TEST_TOOLS||'/tmp/thetowers-gothic-assets/node_modules';
const {chromium}=await import(pathToFileURL(toolsRoot+'/playwright-core/index.mjs'));
const {default:AxeBuilder}=await import(pathToFileURL(toolsRoot+'/@axe-core/playwright/dist/index.mjs'));
const url=process.env.UI_TEST_URL||'http://127.0.0.1:3001',out=process.env.UI_TEST_OUTPUT||'/tmp/thetowers-gothic-assets/screenshots';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.UI_TEST_CHROMIUM||'/home/djin/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:1000}}),state=await installFixtures(context),page=await context.newPage(),errors=[],failedRequests=[],passed=[],accessibility=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failedRequests.push({url:r.url(),status:r.status()})});
async function go(path){await page.goto(url+path);await page.waitForLoadState('networkidle');await page.evaluate(()=>document.fonts.ready)}
async function capture(name){await page.screenshot({path:`${out}/${name}.png`,fullPage:true})}
async function axe(name){const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();accessibility.push({page:name,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))})}
async function login(p,email='admin@example.invalid'){await p.goto(url+'/');await p.getByLabel('E-mail').fill(email);await p.getByLabel('Senha',{exact:true}).fill('test-password-123');await p.getByRole('button',{name:'Entrar',exact:true}).click();await p.waitForURL('**/central')}
try {
 await go('/');await capture('login-after');await axe('login');await login(page);
 await capture('central-after');await axe('central');
 assert.ok(state.requests.some(r=>r.path==='auth/login'&&r.body.password==='test-password-123'));
 assert.equal(await page.locator('.tt-sidebar a[href="/aria"]').count(),1);passed.push('login e navegação administrativa preservados');
 await go('/arquivo/agents');await page.getByLabel('Pesquisar por nome').fill('Agente');await page.getByRole('button',{name:'Pesquisar',exact:true}).click();await page.waitForURL('**q=Agente');await capture('catalogo-after');await axe('catalogo');
 assert.ok(state.requests.some(r=>r.path==='agents'&&r.search.includes('q=Agente')));passed.push('pesquisa de catálogo mantém o contrato da API');
 await go('/ficha/agents/'+agentId);await page.locator('.attribute-sigil').waitFor();await capture('dossie-after');await axe('dossie');
 await page.getByRole('button',{name:/^2 Força FOR/}).click();await page.locator('.dossier-roll').filter({hasText:'maior resultado'}).waitFor();
 assert.equal(await page.locator('.dossier-roll').innerText().then(t=>(t.match(/Dados: ([^·]+)/)?.[1].split(',').length)),2);
 await page.getByRole('tab',{name:'Inventário',exact:true}).click();await page.getByRole('heading',{name:'Inventário vazio',exact:true}).waitFor();
 await page.getByRole('button',{name:'Personalização',exact:true}).click();const name=page.getByLabel('Personagem',{exact:true});await name.fill('Rascunho preservado');
 await page.locator('.tt-sidebar').getByRole('link',{name:'Central',exact:true}).click();const guard=page.getByRole('alertdialog',{name:'Alterações não salvas'});await guard.waitFor();assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Continuar editando');
 await page.getByRole('button',{name:'Continuar editando',exact:true}).click();assert.equal(await name.inputValue(),'Rascunho preservado');
 await page.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByRole('status').filter({hasText:/salv/i}).waitFor();
 assert.ok(state.requests.some(r=>r.path===`agents/${agentId}`&&r.method==='PUT'&&r.headers['if-match']==='"2"'));
 passed.push('círculo autoral, 2d20 por atributo, abas, rascunhos e salvamento versionado preservados');
 await page.getByRole('button',{name:'Personalização',exact:true}).click();await page.getByLabel('Personagem',{exact:true}).fill('Rascunho em conflito');state.conflict=true;
 await page.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByRole('heading',{name:'O registro mudou em outra aba ou sessão',exact:true}).waitFor();
 await page.getByRole('button',{name:'Comparar com versão salva',exact:true}).click();await page.getByRole('button',{name:'Reaplicar alterações para revisar',exact:true}).click();assert.equal(await page.getByLabel('Personagem',{exact:true}).inputValue(),'Rascunho em conflito');
 await page.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByRole('status').filter({hasText:/salv/i}).waitFor();passed.push('conflito 412 conserva o rascunho e permite comparação e reaplicação');

 await go('/mesa/'+campaignId);await capture('campanha-after');await axe('campanha');await page.getByRole('tab',{name:/Agentes/}).click();await page.getByRole('heading',{name:'Agentes da campanha',exact:true}).waitFor();passed.push('campanha mantém acesso aos agentes em aba separada');
 await go('/aria');await capture('aria-after');await axe('aria');await page.getByRole('checkbox',{name:'Todos',exact:true}).uncheck();await page.getByRole('checkbox',{name:'Período histórico',exact:true}).check();passed.push('enciclopédia mantém seleção por checkbox');
 await go('/aria/cronologia');assert.equal(await page.locator('.aria-time-axis').count(),1);await page.locator('.aria-time-event-caption').click();await page.getByRole('complementary').getByRole('heading',{name:'Acontecimento de demonstração',exact:true}).waitFor();await capture('cronologia-after');await axe('cronologia');passed.push('cronologia horizontal única permanece clicável');
 await go('/architect');await capture('architect-after');await axe('architect');
 await go('/architect/777777777777777777777777');await capture('sala-after');await axe('sala');await page.getByRole('button',{name:'Chat do grupo',exact:true}).click();await page.getByRole('textbox',{name:/Mensagem/}).fill('Mensagem local sem IA');await page.getByRole('button',{name:'Enviar mensagem sem IA',exact:true}).click();await page.getByRole('status').filter({hasText:'Mensagem enviada.'}).waitFor();
 assert.ok(state.requests.some(r=>r.path.endsWith('/chat')&&r.method==='POST'));assert.equal(state.requests.filter(r=>r.path.includes('resolve')).length,0);passed.push('chat da sala preservado, sem geração de IA');
 await go('/habilidades/novo');await page.getByLabel('Nome',{exact:true}).fill('Habilidade de teste');await page.getByLabel('Descrição',{exact:true}).fill('Conteúdo fictício de validação.');await page.getByRole('button',{name:'Salvar',exact:true}).click();await page.waitForURL('**/ficha/homebrews/*');assert.ok(state.ability);passed.push('botões compartilhados preservam envio de formulário e criação de habilidade');
 for(const width of [360,390,768]){
  await page.setViewportSize({width,height:900});
  for(const path of ['/central','/arquivo/agents','/ficha/agents/'+agentId,'/mesa/'+campaignId,'/aria','/aria/cronologia','/architect','/architect/777777777777777777777777','/agentes/novo']){
   await go(path);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow ${width} ${path}`);
  }
  await go('/central');const menu=page.locator('.tt-mobile-navigation');await menu.locator('summary').first().click();await menu.getByRole('link',{name:'Agentes',exact:true}).click();await page.waitForURL('**/arquivo/agents');assert.equal(await menu.getAttribute('open'),null);
  if(width===390){await go('/central');await capture('central-mobile-after');await axe('central-mobile');await go('/ficha/agents/'+agentId);await capture('dossie-mobile-after');await axe('dossie-mobile');}
 }
 passed.push('nove telas sem overflow em 360, 390 e 768 px; navegação móvel funcional');
 await page.emulateMedia({reducedMotion:'reduce'});assert.ok(await page.locator('button').first().evaluate(n=>parseFloat(getComputedStyle(n).transitionDuration)<=.001));passed.push('movimento reduzido respeitado');
 const reader=await browser.newContext({viewport:{width:1440,height:1000}});await installFixtures(reader);const rp=await reader.newPage();await login(rp,'reader@example.invalid');assert.equal(await rp.getByRole('link',{name:'Arquivo de Ária',exact:true}).count(),0);await reader.close();passed.push('conta comum não recebe navegação administrativa');
 assert.deepEqual(errors,[]);
 await rm(out+'/failure.json',{force:true});
 await writeFile(out+'/verification.json',JSON.stringify({passed,javascriptErrors:errors,failedRequests,accessibility},null,2));
 console.log(JSON.stringify({passed,javascriptErrors:errors,failedRequests,accessibility},null,2));
 assert.equal(accessibility.flatMap(p=>p.violations).length,0,'Violações de acessibilidade detectadas; consulte verification.json');
} catch(e){await writeFile(out+'/failure.json',JSON.stringify({message:e.message,url:page.url(),body:(await page.locator('body').innerText()).slice(-2200),errors,failedRequests,accessibility},null,2));console.log(e.message);throw e;} finally {await browser.close()}
