(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const CATEGORIES = [
    ['Education', 'education'],
    ['Health', 'health'],
    ['Business', 'business'],
    ['Travels & Tourism', 'travels-tourism'],
    ['Science & Tech', 'science-tech'],
    ['Podcasts', 'podcasts'],
    ['Family & Parenting', 'family-parenting'],
    ['Love and Relationship', 'love-relationship'],
    ['Faith and Mentorship', 'faith-mentorship'],
    ['Visual Arts and Design', 'visual-arts-and-design']
  ];

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function image(path, alt) {
    if (!path) return null;
    const value = String(path);
    const element = node('img');
    const remote = value.startsWith('http://') || value.startsWith('https://') || value.startsWith('//');
    if (remote) {
      element.src = value;
    } else {
      let local = value;
      while (local.startsWith('/')) local = local.slice(1);
      element.src = '/' + local;
    }
    element.alt = alt || '';
    element.loading = 'lazy';
    element.decoding = 'async';
    return element;
  }

  function articleUrl(article) {
    return article.public_path || ('/news/posts/' + encodeURIComponent(article.slug) + '.html');
  }

  function metadata(article) {
    const wrap = node('div', 'vv-meta');
    const date = new Date(article.published_at || '');
    const readableDate = Number.isNaN(date.getTime())
      ? (article.published_at || '')
      : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    wrap.append(
      node('span', null, readableDate),
      node('i'),
      node('span', null, (article.read_minutes || 5) + ' min read')
    );
    return wrap;
  }

  function featuredCard(article) {
    const card = node('article', 'vv-feature-card');
    const imageLink = node('a', 'vv-feature-image');
    imageLink.href = articleUrl(article);
    imageLink.setAttribute('aria-label', 'Read ' + article.title);
    const picture = image(article.hero_image_path, article.hero_image_alt || article.title);
    if (picture) imageLink.append(picture);
    imageLink.append(node('span', 'vv-image-label', article.category || 'Education'));

    const body = node('div', 'vv-feature-content');
    body.append(
      metadata(article),
      node('h2', null, article.title),
      node('p', null, article.excerpt || article.subtitle || '')
    );
    const read = node('a', 'vv-primary-btn', 'Read Article →');
    read.href = articleUrl(article);
    body.append(read);
    card.append(imageLink, body);
    return card;
  }

  function interestingCard(article) {
    const card = node('article', 'vv-side-card');
    const link = node('a', 'vv-side-main');
    link.href = articleUrl(article);
    const copy = node('div', 'vv-side-copy');
    copy.append(
      node('span', 'vv-pill', article.category || 'Education'),
      metadata(article),
      node('h3', null, article.title)
    );
    link.append(copy);
    const picture = image(article.hero_image_path, article.hero_image_alt || article.title);
    if (picture) link.append(picture);
    link.append(node('span', 'vv-side-arrow', '→'));
    card.append(link);
    return card;
  }

  function exploreCard(article) {
    const card = node('article', 'vv-mini-card');
    card.dataset.search = [
      article.title, article.category, article.author, article.excerpt, article.subtitle
    ].join(' ').toLowerCase();

    const link = node('a');
    link.href = articleUrl(article);
    const picture = image(article.hero_image_path, article.hero_image_alt || article.title);
    if (picture) link.append(picture);

    const body = node('div', 'vv-mini-body');
    body.append(
      node('span', 'vv-pill', article.category || 'Education'),
      node('h3', null, article.title),
      node('p', null, article.excerpt || article.subtitle || '')
    );
    link.append(body);
    card.append(link);
    return card;
  }

  function sortArticles(items, mode) {
    const sorted = items.slice();
    if (mode === 'oldest') {
      sorted.sort((a, b) => new Date(a.published_at || 0) - new Date(b.published_at || 0));
    } else if (mode === 'author') {
      sorted.sort((a, b) => String(a.author || '').localeCompare(String(b.author || '')));
    } else if (mode === 'read-short') {
      sorted.sort((a, b) => (a.read_minutes || 5) - (b.read_minutes || 5));
    } else if (mode === 'read-long') {
      sorted.sort((a, b) => (b.read_minutes || 5) - (a.read_minutes || 5));
    } else {
      sorted.sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
    }
    return sorted;
  }

  function selectedCategory() {
    const slug = new URLSearchParams(window.location.search).get('category') || '';
    return CATEGORIES.find(category => category[1] === slug) || null;
  }

  function setCategoryNavigation(category) {
    document.querySelectorAll('[data-news-category]').forEach(link => {
      if (category && link.dataset.newsCategory === category[0]) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function resolveSlugs(values, bySlug, excluded) {
    const result = [];
    (Array.isArray(values) ? values : []).forEach(value => {
      const slug = typeof value === 'string' ? value : (value && value.slug);
      const article = slug ? bySlug.get(slug) : null;
      if (article && !excluded.has(article.slug) && !result.some(item => item.slug === article.slug)) {
        result.push(article);
      }
    });
    return result;
  }

  function showEmptyState(host, category, hasSearch) {
    if (!host) return;
    host.replaceChildren();
    if (hasSearch) {
      host.textContent = 'No articles matched your search. Try another phrase.';
      return;
    }
    if (category) {
      host.append(
        node('strong', null, 'Something interesting is on the way.'),
        node('span', null, 'We don’t have any articles in this category just yet. Check back soon for fresh stories, insights and updates.')
      );
      const back = node('a', 'vv-primary-btn', 'Explore all News →');
      back.href = '/news/';
      host.append(back);
      return;
    }
    host.textContent = 'There are no published News articles yet.';
  }

  async function init() {
    const featureColumn = document.querySelector('.vv-feature-column');
    const interestingSection = document.querySelector('.vv-interesting');
    const interestingList = document.querySelector('.vv-interesting .vv-side-list');
    const grid = $('postGrid');
    const empty = $('emptyState');
    const heading = document.querySelector('.vv-more-head h2');
    const search = $('newsSearch');
    const sort = $('newsSort');

    if (featureColumn) featureColumn.replaceChildren(node('p', 'vv-news-loading', 'Loading the latest News…'));
    if (interestingList) interestingList.replaceChildren(node('p', 'vv-news-loading', 'Loading recommendations…'));
    if (grid) grid.replaceChildren();
    if (empty) empty.hidden = true;

    try {
      const response = await fetch('/api/news/public', {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.message || ('News request failed (' + response.status + ').'));
      }

      const articles = (Array.isArray(data.articles) ? data.articles : [])
        .filter(article => article && article.slug && article.status !== 'unpublished')
        .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
      const category = selectedCategory();
      const categoryName = category ? category[0] : '';
      setCategoryNavigation(category);

      const bySlug = new Map();
      articles.forEach(article => bySlug.set(article.slug, article));

      const homepage = data.homepage || {};
      const featured = resolveSlugs(homepage.featured, bySlug, new Set()).slice(0, 2);
      articles.forEach(article => {
        if (featured.length < 2 && !featured.some(item => item.slug === article.slug)) {
          featured.push(article);
        }
      });

      if (featureColumn) {
        if (category) {
          featureColumn.hidden = true;
        } else {
          featureColumn.hidden = false;
          const nodes = [node('div', 'vv-section-heading', 'Featured')];
          featured.forEach(article => nodes.push(featuredCard(article)));
          featureColumn.replaceChildren(...nodes);
        }
      }

      if (interestingSection) interestingSection.hidden = !!category;
      if (interestingList && !category) {
        const excluded = new Set(featured.map(article => article.slug));
        let selected = resolveSlugs(homepage.interesting, bySlug, excluded).slice(0, 4);
        if (!selected.length) {
          selected = articles.filter(article => !excluded.has(article.slug)).slice(0, 4);
        }
        const nodes = selected.map(interestingCard);
        interestingList.replaceChildren(...nodes);
      }

      if (heading) heading.textContent = category ? categoryName + ' News' : 'More from the news';
      const scoped = category ? articles.filter(article => article.category === categoryName) : articles;

      function draw() {
        const sorted = sortArticles(scoped, sort ? sort.value : 'newest');
        const query = search ? search.value.trim().toLowerCase() : '';
        const visible = sorted.filter(article => {
          if (!query) return true;
          return [article.title, article.category, article.author, article.excerpt, article.subtitle]
            .join(' ').toLowerCase().includes(query);
        });

        if (grid) grid.replaceChildren(...visible.map(exploreCard));
        if (empty) {
          empty.hidden = visible.length > 0;
          if (!visible.length) showEmptyState(empty, category, !!query);
        }
      }

      if (sort) sort.addEventListener('change', draw);
      if (search) search.addEventListener('input', draw);
      draw();
    } catch (error) {
      console.error('News homepage could not load:', error);
      const message = error && error.message ? error.message : 'Please refresh this page in a moment.';
      if (featureColumn) featureColumn.replaceChildren(node('p', 'vv-news-error', 'News could not be loaded: ' + message));
      if (interestingList) interestingList.replaceChildren();
      if (grid) grid.replaceChildren();
      if (empty) {
        empty.hidden = false;
        empty.textContent = 'We could not load the latest News. Please refresh this page in a moment.';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();