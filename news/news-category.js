/* Victorious Visuals News — category homepage renderer */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const categories=[["Education","education"],["Health","health"],["Business","business"],["Travels & Tourism","travels-tourism"],["Science & Tech","science-tech"],["Podcasts","podcasts"],["Family & Parenting","family-parenting"],["Love and Relationship","love-relationship"],["Faith and Mentorship","faith-mentorship"],["Visual Arts and Design","visual-arts-and-design"]];
const descriptions={
"Education":"Ideas, practical learning and insights to help you grow your knowledge and skills.",
"Health":"Useful perspectives and stories about wellbeing, healthy living and informed choices.",
"Business":"Business thinking, entrepreneurship, marketing and ideas for sustainable growth.",
"Travels & Tourism":"Destinations, travel experiences and stories from the world of tourism.",
"Science & Tech":"Technology, innovation, science and the ideas shaping tomorrow.",
"Podcasts":"Conversations, audio stories and perspectives from the Victorious Visuals News community.",
"Family & Parenting":"Stories and guidance on family life, parenting and relationships at home.",
"Love and Relationship":"Thoughtful perspectives on love, connection and building healthy relationships.",
"Faith and Mentorship":"Encouragement, faith, personal growth and lessons from mentorship.",
"Visual Arts and Design":"Creative practice, visual communication, design culture and the world of art."
};
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const url=a=>a.public_path||('/news/posts/'+encodeURIComponent(a.slug)+'.html');
const pic=(a)=>{if(!a.hero_image_path)return null;const i=node('img');const p=String(a.hero_image_path);i.src=/^https?:\/\//i.test(p)?p:'/'+p.replace(/^\/+/, '');i.alt=a.hero_image_alt||a.title||'';i.loading='lazy';i.decoding='async';return i;};
const date=a=>{const d=new Date(a.published_at||'');return Number.isNaN(d.getTime())?'':d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});};
const meta=a=>{const m=node('div','vv-meta');m.append(node('span','',date(a)),node('i'),node('span','',(a.read_minutes||5)+' min read'),node('i'),node('span','vv-card-views',Number(a.views||0).toLocaleString()+' views'));return m;};
const resolve=(slugs,map)=>{const out=[];(Array.isArray(slugs)?slugs:[]).forEach(s=>{const a=map.get(s);if(a&&!out.some(x=>x.slug===a.slug))out.push(a);});return out;};
function empty(host,title,copy){host.replaceChildren();const box=node('div','vv-category-empty');box.append(node('strong','',title),node('span','',copy));host.append(box);}
function heroCard(a,index,total){const link=node('a');link.href=url(a);link.setAttribute('aria-label','Read story: '+a.title);const image=pic(a);if(image)link.append(image);const shade=node('div','vv-category-hero-shade');shade.append(node('span','vv-pill',a.category||''),node('h2','',a.title),node('div','vv-category-hero-meta',(date(a)?date(a)+' · ':'')+'By '+(a.author||'Victorious Visuals')+' · '+Number(a.views||0).toLocaleString()+' views'),node('span','vv-category-read','Read Story →'));link.append(shade);return link;}
function topCard(a){const article=node('article','vv-category-top-card');const link=node('a');link.href=url(a);const image=pic(a);if(image)link.append(image);const body=node('div','vv-category-card-body');body.append(node('span','vv-pill',a.category||''),node('h3','',a.title),meta(a));link.append(body);article.append(link);return article;}
function moreRow(a){const row=node('article','vv-category-story-row');const imageLink=node('a');imageLink.href=url(a);const image=pic(a);if(image)imageLink.append(image);const copy=node('div','vv-category-story-copy');const titleLink=node('a');titleLink.href=url(a);titleLink.append(node('h3','',a.title));copy.append(node('span','vv-pill',a.category||''),titleLink,node('p','',a.excerpt||a.subtitle||''),meta(a));row.append(imageLink,copy);return row;}
function init(){
 const slug=document.body.dataset.newsCategoryPage||'',entry=categories.find(x=>x[1]===slug);if(!entry)return;
 const name=entry[0],heroStage=$('categoryHeroStage'),heroControls=$('categoryHeroControls'),topHost=$('categoryTopStories'),moreHost=$('categoryMoreStories'),moreBtn=$('categoryTopMore');
 document.querySelectorAll('[data-news-category]').forEach(a=>{if(a.dataset.newsCategory===name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 document.title=name+' News | Victorious Visuals';
 const intro=document.querySelector('.vv-category-intro p');if(intro)intro.textContent=descriptions[name]||'Stories and updates from '+name+'.';
 fetch('/api/news/public',{cache:'no-store',headers:{Accept:'application/json'}}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok||!d.success)throw Error(d.message||'News could not be loaded.');return d;}).then(data=>{
  const rows=(data.articles||[]).filter(a=>a&&a.slug&&a.category===name).sort((a,b)=>new Date(b.published_at||0)-new Date(a.published_at||0)),map=new Map(rows.map(a=>[a.slug,a])),cfg=(data.category_pages||{})[name]||{};
  if(!rows.length){empty(heroStage,'Fresh stories are coming soon.','We do not have a published story in this category yet. Please check back for new updates.');empty(topHost,'No Top Stories yet.','Top Stories will appear here as articles are published.');empty(moreHost,'More stories are on the way.','New articles in this category will appear here.');moreBtn.hidden=true;return;}
  const manualHero=resolve(cfg.hero_slugs,map),manualTop=resolve(cfg.top_story_slugs,map),reserved=new Set([...manualHero,...manualTop].map(a=>a.slug));
  const hero=manualHero.slice(0,5);for(const a of rows){if(hero.length>=5)break;if(!reserved.has(a.slug))hero.push(a);}
  const usedHero=new Set(hero.map(a=>a.slug)),top=manualTop.slice(0,7);for(const a of rows){if(top.length>=7)break;if(!usedHero.has(a.slug)&&!top.some(x=>x.slug===a.slug))top.push(a);}
  const used=new Set([...usedHero,...top.map(a=>a.slug)]),more=rows.filter(a=>!used.has(a.slug));
  let index=0,timer=null,paused=false;
  const showHero=()=>{heroStage.replaceChildren(heroCard(hero[index],index,hero.length));const count=node('span','vv-category-hero-count','Story '+(index+1)+' of '+hero.length);const buttons=node('div','vv-category-hero-buttons');const prev=node('button','','‹'),next=node('button','','›');prev.type=next.type='button';prev.setAttribute('aria-label','Previous featured story');next.setAttribute('aria-label','Next featured story');prev.addEventListener('click',()=>{index=(index-1+hero.length)%hero.length;showHero();});next.addEventListener('click',()=>{index=(index+1)%hero.length;showHero();});buttons.append(prev,next);const dots=node('div','vv-category-hero-dots');hero.forEach((a,i)=>{const b=node('button');b.type='button';b.setAttribute('aria-label','Show featured story '+(i+1));if(i===index)b.setAttribute('aria-current','true');b.addEventListener('click',()=>{index=i;showHero();});dots.append(b);});heroControls.replaceChildren(count,dots,buttons);};
  if(hero.length){showHero();if(hero.length>1){heroStage.addEventListener('mouseenter',()=>paused=true);heroStage.addEventListener('mouseleave',()=>paused=false);timer=setInterval(()=>{if(!paused){index=(index+1)%hero.length;showHero();}},5500);}}else empty(heroStage,'No featured stories yet.','Select up to five hero stories in News Management or allow automatic selection.');
  let shown=Math.min(3,top.length);const drawTop=()=>{topHost.replaceChildren(...top.slice(0,shown).map(topCard));moreBtn.hidden=shown>=top.length;moreBtn.textContent='Show one more Top Story ('+shown+' of '+top.length+')';};drawTop();moreBtn.addEventListener('click',()=>{shown=Math.min(top.length,shown+1);drawTop();});
  if(more.length)moreHost.replaceChildren(...more.map(moreRow));else empty(moreHost,'You are all caught up.','There are no additional published stories in this category right now.');
 }).catch(error=>{console.error('Category News page failed to load',error);empty(heroStage,'News could not be loaded.','Please refresh this page in a moment.');empty(topHost,'Stories are temporarily unavailable.','Please refresh this page.');empty(moreHost,'Stories are temporarily unavailable.','Please refresh this page.');moreBtn.hidden=true;});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();