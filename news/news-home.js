(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const CATEGORIES = [
    ['Education','education'],['Health','health'],['Business','business'],
    ['Travels & Tourism','travels-tourism'],['Science & Tech','science-tech'],
    ['Podcasts','podcasts'],['Family & Parenting','family-parenting'],
    ['Love and Relationship','love-relationship'],['Faith and Mentorship','faith-mentorship'],
    ['Visual Arts and Design','visual-arts-and-design']
  ];
  function node(tag, cls, text) { const el=document.createElement(tag); if(cls)el.className=cls; if(text!==undefined)el.textContent=text; return el; }
  function image(path,alt){if(!path)return null;const el=node('img');const value=String(path);if(/^https?:\/\//i.test(value)||value.startsWith('//'))el.src=value;else el.src='/'+value.replace(/^\/+/, '');el.alt=alt||'';el.loading='lazy';el.decoding='async';return el;}
  function url(a){return a.public_path||('/news/posts/'+encodeURIComponent(a.slug)+'.html');}
  function meta(a){const d=new Date(a.published_at||'');const date=Number.isNaN(d.getTime())?(a.published_at||''):d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});const m=node('div','vv-meta');m.append(node('span',null,date),node('i'),node('span',null,(a.read_minutes||5)+' min read'),node('i'),node('span','vv-card-views',Number(a.views||0).toLocaleString()+' views'));return m;}
  function featureCard(a){const card=node('article','vv-feature-card');const link=node('a','vv-feature-image');link.href=url(a);link.setAttribute('aria-label','Read '+a.title);const pic=image(a.hero_image_path,a.hero_image_alt||a.title);if(pic)link.append(pic);const overlay=node('span','vv-feature-overlay');overlay.append(node('span','vv-feature-category',a.category||'News'),node('h1',null,a.title),node('span','vv-feature-byline',(a.published_at?new Date(a.published_at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'')+'  By '+(a.author||'Victorious Visuals')),node('span','vv-feature-views',Number(a.views||0).toLocaleString()+' views'));link.append(overlay);card.append(link);return card;}
  function sideCard(a){const card=node('article','vv-side-card');const link=node('a','vv-side-main');link.href=url(a);const copy=node('div','vv-side-copy');copy.append(node('span','vv-pill',a.category||'News'),meta(a),node('h3',null,a.title));link.append(copy);const pic=image(a.hero_image_path,a.hero_image_alt||a.title);if(pic)link.append(pic);card.append(link);return card;}
  function topCard(a){const card=node('article','vv-top-story-card');const link=node('a');link.href=url(a);const pic=image(a.hero_image_path,a.hero_image_alt||a.title);if(pic)link.append(pic);const copy=node('div','vv-top-story-copy');copy.append(node('span','vv-pill',a.category||'News'),node('h3',null,a.title),meta(a));link.append(copy);card.append(link);return card;}
  function exploreCard(a){const card=node('article','vv-mini-card');const link=node('a');link.href=url(a);const pic=image(a.hero_image_path,a.hero_image_alt||a.title);if(pic)link.append(pic);const body=node('div','vv-mini-body');body.append(node('span','vv-pill',a.category||'News'),meta(a),node('h3',null,a.title),node('p',null,a.excerpt||a.subtitle||''));link.append(body);card.append(link);return card;}
  function sortItems(items,mode){const out=items.slice();if(mode==='oldest')out.sort((a,b)=>new Date(a.published_at||0)-new Date(b.published_at||0));else if(mode==='author')out.sort((a,b)=>String(a.author||'').localeCompare(String(b.author||'')));else if(mode==='read-short')out.sort((a,b)=>(a.read_minutes||5)-(b.read_minutes||5));else if(mode==='read-long')out.sort((a,b)=>(b.read_minutes||5)-(a.read_minutes||5));else out.sort((a,b)=>new Date(b.published_at||0)-new Date(a.published_at||0));return out;}
  function selectedCategory(){const slug=new URLSearchParams(location.search).get('category')||'';return CATEGORIES.find(x=>x[1]===slug)||null;}
  function setCategoryNav(category){document.querySelectorAll('[data-news-category]').forEach(a=>{if(category&&a.dataset.newsCategory===category[0])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
  function resolve(values,bySlug,excluded){const out=[];(Array.isArray(values)?values:[]).forEach(v=>{const slug=typeof v==='string'?v:v&&v.slug;const a=slug?bySlug.get(slug):null;if(a&&!excluded.has(a.slug)&&!out.some(x=>x.slug===a.slug))out.push(a);});return out;}
  function empty(host,category,searching){host.replaceChildren();host.classList.add('vv-category-empty');if(searching){host.append(node('strong',null,'No matching stories'),node('span',null,'Try another search phrase or clear your search.'));return;}host.append(node('strong',null,category?'Fresh stories are coming soon.':'No published stories yet.'),node('span',null,category?'We do not have an article in this category just yet. Please check back for new stories and updates.':'New stories will appear here once they are published.'));if(category){const a=node('a','vv-primary-btn','Explore all News →');a.href='/news/';host.append(a);}}
  async function init(){
    const feature=$('featuredStoryHost'),interesting=document.querySelector('.vv-interesting'),interestingList=document.querySelector('.vv-interesting .vv-side-list'),topGrid=$('topStoriesGrid'),explore=$('postGrid'),emptyHost=$('emptyState'),heading=document.querySelector('.vv-more-head h2'),search=$('newsSearch'),sort=$('newsSort');
    try{
      const r=await fetch('/api/news/public',{cache:'no-store',headers:{Accept:'application/json'}});const data=await r.json().catch(()=>({}));if(!r.ok||!data.success)throw Error(data.message||'News could not be loaded.');
      const articles=(Array.isArray(data.articles)?data.articles:[]).filter(a=>a&&a.slug&&a.status!=='unpublished').sort((a,b)=>new Date(b.published_at||0)-new Date(a.published_at||0));
      const category=selectedCategory(),name=category?category[0]:'';setCategoryNav(category);
      const bySlug=new Map(articles.map(a=>[a.slug,a])),home=data.homepage||{};
      const featured=resolve(home.featured,bySlug,new Set()).slice(0,1);
      if(!featured.length&&articles.length)featured.push(articles[0]);
      const excluded=new Set(featured.map(a=>a.slug));
      let top=resolve(home.top_stories,bySlug,excluded).slice(0,3);
      if(top.length<3)for(const a of articles){if(top.length>=3)break;if(!excluded.has(a.slug)&&!top.some(x=>x.slug===a.slug))top.push(a);}
      const used=new Set([...excluded,...top.map(a=>a.slug)]);
      let more=resolve(home.interesting,bySlug,used).slice(0,6);
      if(more.length<3)for(const a of articles){if(more.length>=3)break;if(!used.has(a.slug)&&!more.some(x=>x.slug===a.slug))more.push(a);}
      if(feature){feature.hidden=!!category;feature.replaceChildren(...(featured.length?featured.map(featureCard):[node('p','vv-category-empty','No Featured story has been selected yet.')]));}
      if(interesting){interesting.hidden=!!category;if(interestingList)interestingList.replaceChildren(...more.map(sideCard));}
      const topSection=document.querySelector('.vv-top-stories');if(topSection){topSection.hidden=!!category;if(topGrid)topGrid.replaceChildren(...top.map(topCard));}
      if(heading)heading.textContent=category?name:'Explore the news';
      const categoryRows=category?[category]:CATEGORIES;
      function draw(){
        if(!explore)return;explore.replaceChildren();const q=search?search.value.trim().toLowerCase():'';
        categoryRows.forEach(([label])=>{const matches=articles.filter(a=>a.category===label);const filtered=sortItems(matches,sort?sort.value:'newest').filter(a=>!q||[a.title,a.category,a.author,a.excerpt,a.subtitle].join(' ').toLowerCase().includes(q)).slice(0,3);const section=node('section','vv-category-section');section.append(node('h3','vv-category-heading',label));const cards=node('div','vv-category-grid');if(filtered.length)cards.append(...filtered.map(exploreCard));else empty(cards,label,!!q);section.append(cards);explore.append(section);});
        if(emptyHost)emptyHost.hidden=true;
      }
      if(sort)sort.addEventListener('change',draw);if(search)search.addEventListener('input',draw);draw();
    }catch(error){console.error('News homepage could not load:',error);if(feature)feature.replaceChildren(node('p','vv-news-error','News could not be loaded. Please refresh in a moment.'));if(interestingList)interestingList.replaceChildren();if(topGrid)topGrid.replaceChildren();if(explore)explore.replaceChildren();if(emptyHost){emptyHost.hidden=false;emptyHost.textContent='We could not load the latest News. Please refresh this page in a moment.';}}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();