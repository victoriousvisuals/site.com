(function(){'use strict';
const host=document.querySelector('[data-random-articles]'),slug=document.body.dataset.currentPost;
const loading=document.querySelector('[data-story-loading]');
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function image(path,alt){if(!path)return null;const e=node('img'),value=String(path),remote=value.startsWith('http://')||value.startsWith('https://')||value.startsWith('//');let local=value;while(local.startsWith('/'))local=local.slice(1);e.alt=alt||'';e.loading='lazy';e.src=remote||value.startsWith('/')?value:'/'+local;return e;}
function hideLoading(){if(loading){loading.classList.add('is-hidden');window.setTimeout(()=>loading.remove(),260);}}
function setupSharing(article){
 const panel=document.querySelector('[data-article-share]');if(!panel)return;
 const title=article.title||document.title||'Victorious Visuals News';
 const path=article.public_path||('/news/posts/'+encodeURIComponent(article.slug||slug)+'.html');
 const url=new URL(path,window.location.origin).href;
 const text=title+' — Victorious Visuals';
 const targets={
  facebook:'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url),
  x:'https://twitter.com/intent/tweet?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text),
  whatsapp:'https://api.whatsapp.com/send?text='+encodeURIComponent(text+' '+url),
  email:'mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text+'\n\n'+url)
 };
 Object.keys(targets).forEach(key=>{const link=panel.querySelector('[data-share="'+key+'"]');if(link)link.href=targets[key];});
 const copy=panel.querySelector('[data-share="copy"]'),feedback=panel.querySelector('[data-share-feedback]');
 if(copy)copy.addEventListener('click',async()=>{try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(url);else{const field=document.createElement('textarea');field.value=url;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Copy unavailable');}if(feedback)feedback.textContent='Article link copied.';copy.classList.add('is-copied');copy.querySelector('span').textContent='Copied';}catch(e){if(feedback)feedback.textContent='Copy unavailable. Please copy the article address from your browser.';}});
}
async function init(){
 try{
  const r=await fetch('/api/news/public/article?slug='+encodeURIComponent(slug),{cache:'no-store',headers:{Accept:'application/json'}}),data=await r.json().catch(()=>({}));
  if(!r.ok||!data.success)throw new Error(data.message||'Article could not be loaded.');
  const a=data.article||{};
  document.querySelectorAll('[data-news-category]').forEach(link=>{if(link.dataset.newsCategory===(a.category||''))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  const heading=document.querySelector('.vv-article-heading'),hero=document.querySelector('.vv-article-hero-image'),content=document.querySelector('.vv-article-body');
  document.title=(a.seo_title||a.title)+' | Victorious Visuals';
  const desc=document.querySelector('meta[name="description"]');if(desc)desc.setAttribute('content',a.seo_description||a.excerpt||'');
  let canonical=document.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}
  canonical.href='https://victoriousvisuals.site'+(a.public_path||('/news/posts/'+a.slug+'.html'));
  if(heading){const pill=heading.querySelector('.vv-pill'),meta=heading.querySelector('.vv-meta'),h1=heading.querySelector('h1'),summary=heading.querySelector('p');if(pill)pill.textContent=a.category||'General';if(meta){const d=new Date(a.published_at||''),date=Number.isNaN(d.getTime())?(a.published_at||''):d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});meta.replaceChildren(node('span',null,date),node('i'),node('span',null,(a.read_minutes||5)+' min read'),node('i'),node('span',null,'By '+(a.author||'Victorious Visuals')),node('i'),node('span','vv-article-views',Number(a.views||0).toLocaleString()+' views'));}if(h1)h1.textContent=a.title||'';if(summary)summary.textContent=a.subtitle||a.excerpt||'';}
  if(hero){const old=hero.querySelector('img');if(a.hero_image_path){const pic=image(a.hero_image_path,a.hero_image_alt||a.title);pic.loading='eager';if(old)old.replaceWith(pic);else hero.replaceChildren(pic);}else hero.hidden=true;}
  if(content)content.innerHTML=a.content_html||'';
  setupSharing(a);
  const viewBadge=heading&&heading.querySelector('.vv-article-views');
  fetch('/api/news/public/view',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({slug:a.slug||slug}),cache:'no-store',keepalive:true})
   .then(response=>response.ok?response.json():null)
   .then(result=>{if(result&&result.success&&viewBadge)viewBadge.textContent=Number(result.views||0).toLocaleString()+' views';})
   .catch(error=>console.warn('News view count could not be updated:',error));
  const all=Array.isArray(data.articles)?data.articles:[],others=all.filter(x=>x.slug!==slug),wanted=Array.isArray(a.recommended_slugs)?a.recommended_slugs:[],chosen=wanted.map(s=>others.find(x=>x.slug===s)).filter(Boolean),pool=chosen.slice();for(const item of others){if(pool.length>=4)break;if(!pool.some(x=>x.slug===item.slug))pool.push(item);}
  if(host)host.replaceChildren(...pool.slice(0,4).map(item=>{const card=node('article','vv-side-card'),ln=node('a','vv-side-main'),copy=node('div','vv-side-copy');ln.href=item.public_path||('/news/posts/'+encodeURIComponent(item.slug)+'.html');copy.append(node('span','vv-pill',item.category||'General'),node('div','vv-meta',(item.published_at||'')+' · '+(item.read_minutes||5)+' min read · '+Number(item.views||0).toLocaleString()+' views'),node('h3',null,item.title));const pic=image(item.hero_image_path,item.hero_image_alt||item.title);if(pic)ln.append(pic);ln.append(copy);card.append(ln);return card;}));
 }catch(error){console.error('Live News article could not load:',error);if(host)host.replaceChildren(node('p','vv-news-error','The latest article content could not be loaded. The saved page version is shown where available.'));const feedback=document.querySelector('[data-share-feedback]');if(feedback)feedback.textContent='Sharing links will be available when the story finishes loading.';}
 finally{hideLoading();}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();