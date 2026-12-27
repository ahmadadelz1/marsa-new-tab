import {chromium} from 'playwright';import fs from 'fs';
const b=await chromium.launch({executablePath:process.env.CH});const p=await b.newPage();const s=fs.readFileSync('logo.svg','utf8');
for(const n of[16,32,48,128]){await p.setViewportSize({width:n,height:n});await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>`+s);await p.screenshot({path:`../extension/icons/${n}.png`,omitBackground:true})}
await b.close();
