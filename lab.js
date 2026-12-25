(()=>{'use strict';
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n},posts=(window.TOKENLAB_POSTS||[]),base=['All','Sandboxes','API credits','Voice AI','Tools','Giveaways','Lab notes'],cats=[...new Set([...base,...posts.map(p=>p.category)])];
const I18N={
  en:{
    nav_posts:'Posts',nav_agent:'Agent',nav_method:'How I verify',
    hero_title:'Free AI credits<br><em>tested first-hand</em>',
    hero_sub:'API credits, sandboxes, and tools for AI builders.<br class="desktop"> Straight notes on what you get, how to claim it, and the catch.',
    hero_cta:'Browse the board',
    term_01:'What actually landed',term_02:'Catches worth knowing',term_03:'Official link only',
    feed_title:'Latest notes',feed_sub:'Free credits, sandboxes, and hands-on field notes',
    search_ph:'Search offers or tools',
    agent_title:'Ask the Tokenlab agent',
    agent_sub:'Runs in your browser and answers only from board data. Bring your own key or try demo mode with no key.',
    method_title:'Free still has fine print',
    method_sub:'Amounts and catches come from real test accounts on the dates shown — not a guarantee every account gets the same terms. Always verify the official page before adding a card, spending credit, or upgrading.',
    count:n=>n+(n===1?' entry':' entries'),
    verified:'Verified ',read:'Read details ↗',
    empty:'No matching offers in this category or search.',
    by:'By SYDEAR',catch_label:'Catch: ',official:'Official site ↗',
    copy:'Copy link',copied:'Copied',copy_fallback:'Copy URL from address bar',
    cats:{All:'All',Sandboxes:'Sandboxes','API credits':'API credits','Voice AI':'Voice AI',Tools:'Tools',Giveaways:'Giveaways','Lab notes':'Lab notes'}
  },
  th:{
    nav_posts:'โพสต์',nav_agent:'เอเจนต์',nav_method:'วิธีเช็ก',
    hero_title:'ของฟรีสาย AI<br><em>ที่ลองมาแล้ว</em>',
    hero_sub:'เครดิต API, เครื่องรันโค้ด และเครื่องมือสำหรับคนทำ AI.<br class="desktop"> บอกตรง ๆ ว่าได้อะไร ต้องทำอะไร และติดเงื่อนไขตรงไหน',
    hero_cta:'สำรวจบันทึก',
    term_01:'ยอดที่ได้จริง',term_02:'เงื่อนไขที่ต้องรู้',term_03:'ลิงก์ต้นทาง',
    feed_title:'บันทึกล่าสุด',feed_sub:'โปรแจก เครดิต และบทความภาคปฏิบัติ',
    search_ph:'ค้นหาโปรหรือเครื่องมือ',
    agent_title:'ถามเอเจนต์ Tokenlab',
    agent_sub:'เอเจนต์รันในเบราว์เซอร์ของคุณ ตอบจากข้อมูลบนบอร์ดเท่านั้น ใส่คีย์ของคุณเองหรือใช้โหมดสาธิตโดยไม่มีคีย์',
    method_title:'ของฟรี อ่านตัวเล็กด้วย',
    method_sub:'ยอดและเงื่อนไขมาจากบัญชีที่ใช้ทดสอบ ณ วันที่ระบุ ไม่ใช่การรับประกันว่าทุกคนได้เหมือนกัน เช็กหน้าทางการอีกครั้งก่อนผูกบัตร ใช้เครดิต หรือสมัครแผนเสียเงิน',
    count:n=>n+' โพสต์',
    verified:'เช็ก ',read:'อ่านรายละเอียด ↗',
    empty:'ยังไม่เจอโพสต์ในหมวดหรือคำค้นนี้',
    by:'โดย SYDEAR',catch_label:'เงื่อนไข: ',official:'เว็บไซต์ทางการ ↗',
    copy:'คัดลอกลิงก์โพสต์',copied:'คัดลอกแล้ว',copy_fallback:'คัดลอกจากแถบที่อยู่ได้เลย',
    cats:{All:'ทั้งหมด',Sandboxes:'Sandboxes','API credits':'เครดิต API','Voice AI':'Voice AI',Tools:'เครื่องมือ',Giveaways:'แจกของ','Lab notes':'บันทึก Lab'}
  }
};
const paramLang=new URLSearchParams(location.search).get('lang');
let lang=(paramLang==='th'||paramLang==='en')?paramLang:(localStorage.getItem('tokenlab-lang')==='th'?'th':'en');
const dialog=$('#detail'),body=$('#postbody');let cat='All',from=null;
const t=k=>I18N[lang][k];
const urlSafe=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}};
for(const c of cats){const b=el('button',null,c);b.type='button';b.addEventListener('click',()=>{cat=c;render()});b.dataset.category=c;$('#filters').append(b)}
function applyLang(){
  document.documentElement.lang=lang;
  $('#lang-en')?.setAttribute('aria-pressed',String(lang==='en'));
  $('#lang-th')?.setAttribute('aria-pressed',String(lang==='th'));
  document.querySelectorAll('[data-i18n]').forEach(n=>{const v=I18N[lang][n.dataset.i18n];if(v!=null)n.textContent=v});
  document.querySelectorAll('[data-i18n-html]').forEach(n=>{const v=I18N[lang][n.dataset.i18nHtml];if(v!=null)n.innerHTML=v});
  const q=$('#query');if(q){q.placeholder=t('search_ph');q.setAttribute('aria-label',t('search_ph'))}
  for(const b of $('#filters').children){b.textContent=t('cats')[b.dataset.category]||b.dataset.category}
  render();
  if(dialog.open)route();
}
function setLang(next){lang=next;try{localStorage.setItem('tokenlab-lang',next)}catch{}applyLang()}
$('#lang-en')?.addEventListener('click',()=>setLang('en'));
$('#lang-th')?.addEventListener('click',()=>setLang('th'));
function render(){const q=$('#query').value.trim().toLowerCase(),v=posts.filter(p=>(cat==='All'||p.category===cat)&&[p.name,p.category,p.offer,p.what,p.catch,p.body].join(' ').toLowerCase().includes(q));for(const b of $('#filters').children)b.setAttribute('aria-pressed',String(b.dataset.category===cat));$('#results').textContent=t('count')(v.length);$('#cards').replaceChildren(...v.map(p=>{const a=el('article','card'),top=el('div','cardtop'),f=el('div','cardfoot'),read=el('a','read',t('read'));top.append(el('span','tag mono',t('cats')[p.category]||p.category),el('span','date',p.verified?t('verified')+p.verified:''));const offer=el('div','offer',p.offer);offer.append(el('span','',p.offerNote));read.href='#post-'+p.id;read.addEventListener('click',()=>{from=read});a.append(top,el('h3',null,p.name));if(p.offer)a.append(offer);a.append(el('p',null,p.what));if(p.catch)a.append(el('div','catch',p.catch));f.append(read);a.append(f);return a}));if(!v.length)$('#cards').append(el('p','empty',t('empty')))}
function route(){const key=location.hash.slice(6),p=location.hash.startsWith('#post-')&&posts.find(p=>p.id===key);if(!p){if(dialog.open)dialog.close();return}const h=el('h2',null,p.name);h.id='post-title';const link=urlSafe(p.url);body.replaceChildren(el('div','sectionmark mono',t('cats')[p.category]||p.category),h,el('div','date',t('by')+(p.verified?' · '+t('verified')+p.verified:'')));if(p.offer)body.append(el('div','offer',[p.offer,p.offerNote].filter(Boolean).join(' · ')));body.append(el('p',null,p.what));if(p.body)body.append(el('p',null,p.body));if(p.catch)body.append(el('div','catch',t('catch_label')+p.catch));if(link){const a=el('a','primary',t('official'));a.href=link;a.target='_blank';a.rel='noopener noreferrer';body.append(a,el('br'))}const b=el('button','copy',t('copy'));b.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);b.textContent=t('copied')}catch{b.textContent=t('copy_fallback')}};body.append(b);if(!dialog.open)dialog.showModal()}
function close(){dialog.close()}
dialog.addEventListener('close',()=>{if(location.hash.startsWith('#post-'))history.replaceState(null,'','#feed');if(from?.isConnected)from.focus()});$('#close').onclick=close;dialog.onclick=e=>{if(e.target===dialog)close()};$('#query').addEventListener('input',render);window.addEventListener('hashchange',route);applyLang();route();
})();
