// Generates icons.js (bundled brand glyphs), wallpapers and the manifest key.
const fs=require('fs'),path=require('path');
const all=Object.values(require('simple-icons/icons'));const by=Object.fromEntries(all.map(i=>[i.slug,i]));
const fresh=Object.fromEntries(Object.values(require('si-new')).filter(i=>i&&i.slug).map(i=>[i.slug,i]));
const out=path.join(__dirname,'../extension');
const hosts={
google:['google.com'],youtube:['youtube.com','youtu.be'],gmail:['mail.google.com','gmail.com'],googledrive:['drive.google.com'],googlemaps:['maps.google.com'],googletranslate:['translate.google.com'],googlecalendar:['calendar.google.com'],googlephotos:['photos.google.com'],googlemeet:['meet.google.com'],googledocs:['docs.google.com'],googlesheets:['sheets.google.com'],googleslides:['slides.google.com'],googlescholar:['scholar.google.com'],
facebook:['facebook.com','fb.com'],messenger:['messenger.com'],instagram:['instagram.com'],whatsapp:['whatsapp.com'],telegram:['telegram.org','t.me'],x:['x.com','twitter.com'],tiktok:['tiktok.com'],snapchat:['snapchat.com'],linkedin:['linkedin.com'],reddit:['reddit.com'],pinterest:['pinterest.com'],discord:['discord.com'],twitch:['twitch.tv'],threads:['threads.net','threads.com'],
netflix:['netflix.com'],spotify:['spotify.com'],soundcloud:['soundcloud.com'],vimeo:['vimeo.com'],imdb:['imdb.com'],applemusic:['music.apple.com'],apple:['apple.com'],icloud:['icloud.com'],steam:['steampowered.com','steamcommunity.com'],
github:['github.com'],gitlab:['gitlab.com'],stackoverflow:['stackoverflow.com'],openai:['openai.com','chatgpt.com'],
amazon:['amazon.com','amazon.eg','amazon.co.uk','amazon.de','amazon.ae','amazon.sa'],ebay:['ebay.com'],aliexpress:['aliexpress.com'],etsy:['etsy.com'],paypal:['paypal.com'],shopify:['shopify.com'],airbnb:['airbnb.com'],uber:['uber.com'],
microsoft:['microsoft.com'],microsoftoutlook:['outlook.com','outlook.live.com','outlook.office.com'],microsoftonedrive:['onedrive.live.com','onedrive.com'],microsoftteams:['teams.microsoft.com','teams.live.com'],microsoftoffice:['office.com'],microsoftbing:['bing.com'],
notion:['notion.so','notion.com'],trello:['trello.com'],slack:['slack.com'],zoom:['zoom.us','zoom.com'],dropbox:['dropbox.com'],canva:['canva.com'],figma:['figma.com'],evernote:['evernote.com'],todoist:['todoist.com'],
wikipedia:['wikipedia.org'],yahoo:['yahoo.com'],medium:['medium.com'],quora:['quora.com'],udemy:['udemy.com'],coursera:['coursera.org'],duolingo:['duolingo.com'],wordpress:['wordpress.com','wordpress.org'],behance:['behance.net'],dribbble:['dribbble.com'],adobe:['adobe.com'],researchgate:['researchgate.net'],pubmed:['pubmed.ncbi.nlm.nih.gov'],duckduckgo:['duckduckgo.com'],brave:['brave.com'],
claude:['claude.ai','claude.com'],googlegemini:['gemini.google.com'],googlekeep:['keep.google.com'],googletasks:['tasks.google.com','calendar.google.com/calendar/u/0/r/tasks'],photopea:['photopea.com'],hostinger:['hostinger.com'],youtubemusic:['music.youtube.com'],chromewebstore:['chromewebstore.google.com','chrome.google.com'],googleforms:['forms.google.com','docs.google.com/forms'],perplexity:['perplexity.ai'],bluesky:['bsky.app'],
ecosia:['ecosia.org'],startpage:['startpage.com'],yandex:['yandex.com','yandex.ru'],
sketchfab:['sketchfab.com'],thingiverse:['thingiverse.com'],printables:['printables.com'],makerworld:['makerworld.com'],cgtrader:['cgtrader.com'],turbosquid:['turbosquid.com'],grabcad:['grabcad.com'],blender:['blender.org','blenderkit.com'],polyhaven:['polyhaven.com'],artstation:['artstation.com'],freepik:['freepik.com'],envato:['envato.com'],shutterstock:['shutterstock.com'],unsplash:['unsplash.com'],pexels:['pexels.com'],pixabay:['pixabay.com'],googlefonts:['fonts.google.com'],flaticon:['flaticon.com'],icons8:['icons8.com'],nounproject:['thenounproject.com']};
for(const k of Object.keys(hosts))if(!by[k]&&!fresh[k]){console.log('no icon for',k);delete hosts[k]}
hosts.googlesheets.push('docs.google.com/spreadsheets');hosts.googleslides.push('docs.google.com/presentation');hosts.googlecalendar.push('google.com/calendar');hosts.googlemaps.push('google.com/maps');
const icons={},hm={};
for(const[s,h]of Object.entries(hosts)){const i=by[s]??fresh[s];icons[s]=[i.title,'#'+i.hex,i.path];h.forEach(x=>hm[x]=s)}
icons.openai[0]='ChatGPT';
fs.writeFileSync(out+'/icons.js','// Brand glyphs from Simple Icons (CC0). Bundled so no icon is ever downloaded.\nexport const ICONS = '+JSON.stringify(icons).replace(/\],"/g,'],\n"')+';\n\nexport const HOSTS = '+JSON.stringify(hm,null,1)+';\n');

// Layered-ridge wallpapers, seeded so they are reproducible.
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const W=1920,H=1080;
function wall(name,seed,sky,ridges,o={}){const r=rng(seed);let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">`+sky.map((c,i)=>`<stop offset="${(i/(sky.length-1)).toFixed(2)}" stop-color="${c}"/>`).join('')+`</linearGradient>`;
 if(o.sun)s+=`<radialGradient id="g"><stop offset="0" stop-color="${o.sun[3]}" stop-opacity=".75"/><stop offset="1" stop-color="${o.sun[3]}" stop-opacity="0"/></radialGradient>`;
 s+=`</defs><rect width="${W}" height="${H}" fill="url(#s)"/>`;
 if(o.stars)for(let i=0;i<o.stars;i++)s+=`<circle cx="${(r()*W).toFixed(0)}" cy="${(r()*H*.6).toFixed(0)}" r="${(.5+r()*1.2).toFixed(1)}" fill="#fff" opacity="${(.2+r()*.6).toFixed(2)}"/>`;
 if(o.sun){const[x,y,R,c]=o.sun;s+=`<circle cx="${x}" cy="${y}" r="${R*5}" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="${R}" fill="${c}"/>`}
 ridges.forEach((c,i)=>{const base=H*(.6+.36*i/ridges.length),amp=(o.amp||70)*(1-.08*i),p=[r()*9,r()*9,r()*9],f=o.freq||1;let d=`M0 ${H}`;
  for(let x=0;x<=W;x+=24){const u=x/W*Math.PI*2*f;const y=base-amp*(Math.sin(u*.8+p[0])*.6+Math.sin(u*1.9+p[1])*.3+(o.rough||0)*Math.sin(u*5.3+p[2])*.22);d+=`L${x} ${y.toFixed(1)}`}
  s+=`<path fill="${c}" d="${d}L${W} ${H}Z"/>`});
 fs.writeFileSync(`${out}/wallpapers/${name}.svg`,s+'</svg>')}
wall('dusk',11,['#1d2347','#4d3d6e','#b0627a','#f0a276'],['#8d5272','#673f66','#432f55','#271f40','#161530'],{sun:[1380,600,46,'#ffd9a0']});
wall('sinai',23,['#5f8fb4','#a9bfc4','#ecd2ae'],['#c79a78','#ad7558','#8a5442','#623a33','#3d2627'],{rough:1,amp:85,freq:1.3});
wall('night',5,['#070b1c','#111b3a','#27396a'],['#1d2d57','#162347','#101a37','#0a1127'],{stars:170,sun:[430,250,30,'#e9edf8'],rough:.8});
wall('sea',42,['#0d4a5e','#2b8291','#92c9c0'],['#2f8b98','#1f7484','#155c6d','#0d4556','#08303f'],{amp:16,freq:3});
wall('forest',77,['#7da091','#b5c8b2','#e4e3c8'],['#7f9f88','#587f6d','#386152','#21453c','#122c28'],{rough:1.2,freq:1.8,amp:75});
wall('slate',8,['#20252d','#2d343f','#3d4654'],['#363f4c','#2c343f','#232a33','#1a1f27'],{amp:55});

// Public key: keeps the same extension ID when loaded from a folder.
const key='MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAn+YdWTz83bM3VjChseYnQq4E8HRZOf8GZwBngVJSu9CG0NQRlnvlrQhpd5aZASLFKa8E7kuZhAVbGlrKdBZHt7LmURXYBDk/URe5AIyJnofKw3hxDvOQbje46Mz8WLq7VJCBVzT8NEUSLr7lYHY1t9ieOsSWzKFbJvy6b3o43LyYsJPYJyjizsqS+37PSlTPKJFBuxNQbswJjorTkFxylixmv6AbXJG4jtUq1oY0Ljbkv1AuDr1muAcA4/0yCveLrlK2aw+ve8zLa3v2Rqd97f3rJi3BHM5ieZMOnlxl0LUL5Cu0FLcdRNAoB2bD4UrWi1z5Sokbq3wrBTsUBpxWnQIDAQAB';
const ic={16:'icons/16.png',32:'icons/32.png',48:'icons/48.png',128:'icons/128.png'};
fs.writeFileSync(out+'/manifest.json',JSON.stringify({manifest_version:3,name:'Marsa New Tab',version:'2.30.0',description:'A private new tab page with a clock, search, shortcuts, folders, to-do list and notes. No ads and no tracking.',minimum_chrome_version:'114',key,icons:ic,action:{default_title:'Open a new tab',default_icon:ic},background:{service_worker:'background.js',type:'module'},chrome_url_overrides:{newtab:'newtab.html'},permissions:['storage','unlimitedStorage','search','identity','alarms','offscreen'],optional_permissions:['notifications'],optional_host_permissions:['https://*/*','http://*/*'],content_security_policy:{extension_pages:"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src https: http: data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"}},null,2)+'\n');
