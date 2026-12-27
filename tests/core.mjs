import {chromium} from 'playwright';import fs from 'fs';import os from 'os';import path from 'path';
const ext=path.resolve('../extension'),dir=fs.mkdtempSync(os.tmpdir()+'/p-');fs.mkdirSync('shots',{recursive:true});
const ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CH,headless:true,viewport:{width:1440,height:860},acceptDownloads:true,args:['--headless=new','--no-sandbox',`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
let fails=0;const ok=(n,c,x='')=>{if(!c)fails++;console.log(c?'PASS':'FAIL',n,c?'':x)};
const reqs=[],errs=[];ctx.on('request',r=>reqs.push(r.url()));
const sw=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker');const id=sw.url().split('/')[2];console.log('id',id);
const open=async()=>{const p=await ctx.newPage();p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));await p.goto('chrome://newtab');await p.waitForSelector('.tile');await p.waitForTimeout(60);if(await p.locator('dialog.tour').count()){await p.keyboard.press('Escape');await p.waitForSelector('dialog.tour',{state:'detached'})}await p.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));return p};
let p=await open();ok('takes over new tab',(await p.title())==='New Tab'&&await p.locator('#clock').isVisible());
const names=()=>p.$$eval('.page',ps=>ps.map(x=>[...x.querySelectorAll('.label')].map(l=>l.textContent)));
const T=n=>p.locator('#track .tile',{has:p.locator(`.label:text-is("${n}")`)});
const S=()=>p.evaluate(()=>chrome.storage.local.get('state').then(r=>r.state));
await p.screenshot({path:'shots/home.png'});
const drag=async(from,x,y,hold=0)=>{const b=await from.locator('.face').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(x-20,y,{steps:6});await p.mouse.move(x,y,{steps:3});if(hold)await p.waitForTimeout(hold)};
const c=async l=>{const b=await l.locator('.face').boundingBox();return[b.x+b.width/2,b.y+b.height/2,b.width]};
// reorder
let[x,y,w]=await c(T('Google'));await drag(T('Maps'),x-w*.45,y);await p.mouse.up();ok('reorder',(await names())[0][0]==='Maps',JSON.stringify(await names()));
// merge
[x,y]=await c(T('Facebook'));await drag(T('Instagram'),x,y);await p.screenshot({path:'shots/drag.png'});await p.mouse.up();ok('merge makes folder',(await names())[0].includes('Folder'));
ok('no folder opened by drop',await p.locator('dialog').count()===0);
await p.waitForTimeout(80);
// folder open, rename, drag out
await T('Folder').click();await p.locator('.folderdlg .title').fill('Social');await p.keyboard.press('Enter');ok('rename folder',(await names())[0].includes('Social'));
await p.screenshot({path:'shots/folder.png'});
{const f=p.locator('dialog .tile').first(),[tx,ty]=await c(T('To-do'));const b=await f.locator('.face').boundingBox();await p.mouse.move(b.x+30,b.y+30);await p.mouse.down();await p.mouse.move(120,500,{steps:8});await p.mouse.move(tx+34,ty,{steps:8});await p.mouse.up()}
ok('drag out of folder',(await names())[0].includes('Facebook'),JSON.stringify(await names()));ok('folder closed',await p.locator('dialog').count()===0);
await p.waitForTimeout(80);
// new page by edge
await drag(T('Gmail'),1430,500,800);await p.mouse.move(700,500,{steps:4});await p.mouse.up();ok('drag to new page',JSON.stringify((await names())[1])==='["Gmail"]',JSON.stringify(await names()));
await p.waitForTimeout(400);await p.screenshot({path:'shots/page2.png'});
await p.keyboard.press('ArrowLeft');await p.waitForTimeout(400);
await p.mouse.move(700,560);await p.mouse.wheel(0,120);await p.waitForTimeout(500);ok('wheel flips',await p.locator('.dot').nth(1).getAttribute('aria-current')==='true');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(400);
// escape
const b4=JSON.stringify(await names());[x,y]=await c(T('Google'));await drag(T('YouTube'),x-30,y);await p.keyboard.press('Escape');await p.mouse.up();ok('escape cancels drag',JSON.stringify(await names())===b4);await p.waitForTimeout(80);
// add
await p.click('#add');await p.locator('dialog input').first().fill('javascript:alert(1)');await p.click('dialog .btn.main');ok('refuses script address',(await p.locator('.err').textContent()).length>5);
await p.locator('dialog input').first().fill('github.com');await p.screenshot({path:'shots/add.png'});await p.click('dialog .btn.main');ok('add w/ auto name',(await names()).flat().includes('GitHub'));
await p.click('#add');await p.locator('dialog input').first().fill('example.com');await p.locator('dialog input').nth(1).fill('عيادة الأسنان');
{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Choose picture')]);await fc.setFiles(ext+'/icons/128.png');await p.waitForSelector('dialog .face img')}
await p.click('dialog .btn.main');ok('picture icon + Arabic',(await S()).pages.flat().some(i=>i.icon?.startsWith('data:image/png')));
// remove & undo
await T('GitHub').click({button:'right'});await p.waitForTimeout(100);await p.screenshot({path:'shots/menu.png'});await p.click('.menu >> text=Remove');ok('remove',!(await names()).flat().includes('GitHub'));await p.click('.toast button');ok('undo',(await names()).flat().includes('GitHub'));
// menu in folder
await T('Google tools').click();await p.locator('dialog .tile').first().click({button:'right'});await p.click('.menu >> text=Take out of folder');ok('menu inside folder',(await names())[0].includes('Drive'));await p.keyboard.press('Escape');
// todo notes
await T('To-do').click();await p.keyboard.type('Buy <b>milk</b>');await p.keyboard.press('Enter');ok('todo text is literal',(await p.locator('.todo li span').first().textContent())==='Buy <b>milk</b>');await p.keyboard.press('Escape');
await T('Notes').click();await p.keyboard.type('hello');await p.keyboard.press('Escape');await p.waitForTimeout(100);ok('notes saved on close',(await S()).notes==='hello');
// settings
await p.click('#settings');await p.evaluate(()=>document.querySelectorAll('.side details').forEach(d=>d.open=true));await p.waitForTimeout(100);await p.screenshot({path:'shots/settings.png'});
await p.click('[title=Night]');await p.locator('.opt',{hasText:'Columns'}).locator('select').selectOption('4');await p.locator('.opt',{hasText:'Rows on each page'}).locator('select').selectOption('2');ok('overflow flows to pages',(await names()).every(a=>a.length<=8)&&(await names()).length>=2);
await p.click('text=24-hour clock');ok('24h',/^\d\d:/.test(await p.textContent('#time'))&&!(await p.textContent('#ampm')));
{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Use your own picture')]);await fc.setFiles('shots/home.png');await p.waitForFunction(()=>document.querySelector('[title="Your picture"]'))}
const[dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Save backup file')]);await dl.saveAs('shots/backup.json');
const snap=JSON.stringify(await names());
// sync + persistence
const p2=await open();ok('second tab same',JSON.stringify(await p2.$$eval('.page',ps=>ps.map(x=>[...x.querySelectorAll('.label')].map(l=>l.textContent))))===snap);
await p2.locator('.tile').first().click({button:'right'});await p2.click('.menu >> text=Remove');await p.waitForTimeout(200);ok('tabs stay in sync',JSON.stringify(await names())!==snap);await p2.close();
{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Restore backup')]);await fc.setFiles('shots/backup.json')}await p.waitForTimeout(500);ok('restore backup',JSON.stringify(await names())===snap,JSON.stringify(await names()));
// hostile backup
fs.writeFileSync('shots/bad.json',JSON.stringify({app:'safe-infinity-new-tab',state:{settings:{engine:'__proto__',cols:1e9,wall:'x")'},pages:[[{type:'link',name:'x',url:'javascript:alert(1)'},{type:'link',name:'ok',url:'https://a.com',icon:'https://evil.com/a.png'},{type:'app',app:'constructor'},null]]}}));
await p.click('#settings');await p.evaluate(()=>document.querySelectorAll('.side details').forEach(d=>d.open=true));{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Restore backup')]);await fc.setFiles('shots/bad.json')}await p.waitForTimeout(400);const st=await S();ok('hostile backup cleaned',st.pages.flat().length===1&&st.pages[0][0].icon===null&&st.settings.cols===12&&st.settings.engine==='default',JSON.stringify(st));
const outside=reqs.filter(u=>!/^(chrome|chrome-extension|data|blob|devtools):/.test(u)&&!u.includes('example.com'));ok('no outside requests',outside.length===0,outside.join());
ok('no console errors',errs.length===0,errs.join('\n'));
// small window
await p.setViewportSize({width:520,height:620});await p.waitForTimeout(200);await p.screenshot({path:'shots/small.png'});ok('no sideways overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.setViewportSize({width:1440,height:860});
// navigation
await ctx.route(/^https?:/,r=>r.fulfill({body:'stub'}));
await p.click('#engine');await p.click('[data-engine=google]');await p.fill('#q','tooth & gum');await p.keyboard.press('Enter');await p.waitForURL(/google/);ok('search goes straight to engine',p.url()==='https://www.google.com/search?q=tooth%20%26%20gum',p.url());
p=await open();await p.fill('#q','github.com');await p.keyboard.press('Enter');await p.waitForURL(/github/);ok('typed address opens',true);
p=await open();{const[n]=await Promise.all([ctx.waitForEvent('page'),p.locator('.tile').first().click({button:'middle'})]);ok('middle click opens a tab',p.url().startsWith('chrome'));await n.close()}await p.locator('.tile').first().click();await p.waitForURL(/a\.com/);ok('shortcut opens directly',p.url()==='https://a.com/',p.url());
console.log(fails?`${fails} FAILED`:'ALL PASSED');await ctx.close();
