import { comparisonLimit } from './core.js';
import { savedIds } from './journey-backup.js';

export function readList(key) {
  try {
    const values = JSON.parse(localStorage.getItem('bilguide:'+key));
    return Array.isArray(values) ? values : [];
  } catch {
    return [];
  }
}

export function readSavedSelection() {
  return {
    favorites:savedIds(readList('favorites')),
    comparison:savedIds(readList('compare')).slice(0,comparisonLimit)
  };
}

export function showSavedCounts(favorites,comparison) {
  for (const [id,count] of [['dock-heart',favorites],['fav-count',favorites],
    ['dock-compare',comparison],['compare-count',comparison]]) {
    const badge = document.getElementById(id);
    badge.hidden = count===0;
    badge.textContent = count;
  }
}

export function restoreCarSelection(container) {
  const {favorites,comparison} = readSavedSelection();
  showSavedCounts(favorites.length,comparison.length);
  if (!container) return;
  for (const button of container.querySelectorAll('[data-fav],[data-compare]')) {
    const selected = button.dataset.fav ? favorites.includes(button.dataset.fav) : comparison.includes(button.dataset.compare);
    button.setAttribute('aria-pressed',String(selected));
    const label = button.querySelector('[data-compare-label]');
    if (label) label.textContent = selected ? 'Valgt' : 'Sammenlign';
  }
}

let toastTimer;
export function toast(message, action) {
  const element = document.getElementById('toast');
  element.textContent = message;
  clearTimeout(toastTimer);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.addEventListener('click',()=>{
      element.textContent = '';
      action.run();
    });
    element.append(' ',button);
  }
  const expire = ()=>{
    if (element.contains(document.activeElement)) {
      toastTimer = setTimeout(expire,2000);
    } else element.textContent = '';
  };
  toastTimer = setTimeout(expire,action ? 12000 : 3600);
}

let menuBound = false;
export function bindSiteMenu() {
  const menu = document.getElementById('site-menu');
  const opener = document.querySelector('[data-open-menu]');
  if (menuBound || !opener || typeof menu?.showModal!=='function') return;
  menuBound = true;
  opener.hidden = false;
  opener.addEventListener('click',()=>{
    opener.focus({preventScroll:true});
    menu.showModal();
  });
  const fallback = document.querySelector('[data-menu-fallback]');
  if (fallback) fallback.hidden = true;
  document.getElementById('close-menu').addEventListener('click',()=>menu.close());
  menu.addEventListener('click',event=>{
    if (event.target===menu || event.target.closest('a')) menu.close();
  });
  menu.addEventListener('close',()=>{
    if (opener?.getClientRects().length) opener.focus({preventScroll:true});
  });
  matchMedia('(min-width:1001px)').addEventListener('change',event=>{
    if (event.matches && menu.open) menu.close();
  });
}

export function deferCarTools(container) {
  let tools;
  function load() {
    return tools ??= import('./app.js').then(({appReady})=>appReady).then(handleCarAction=>{
      if (handleCarAction) container.removeEventListener('click',activate,true);
      return handleCarAction;
    }).catch(()=>{
      tools = undefined;
      toast('Bilverktøyene kunne ikke lastes. Prøv igjen.');
    });
  }
  function activate(event) {
    const button = event.target.closest('button[data-fav],button[data-compare]');
    if (!button) return;
    event.stopPropagation();
    if (button.hasAttribute('aria-busy')) return;
    button.setAttribute('aria-busy','true');
    load().then(handleCarAction=>{
      button.removeAttribute('aria-busy');
      handleCarAction?.(button);
    });
  }
  container.addEventListener('click',activate,true);
  return load;
}

export function bindNewsCategories() {
  const tabs = document.getElementById('news-tabs');
  if (!tabs) return;
  const articles = [...document.querySelectorAll('#news-list [data-article-category]')];
  const buttons = [...tabs.querySelectorAll('button')];
  const empty = document.getElementById('news-empty');
  const status = document.getElementById('news-status');
  for (const button of buttons) {
    button.addEventListener('click',()=>{
      const category = button.dataset.newsKind;
      for (const option of buttons) option.setAttribute('aria-pressed',String(option===button));
      let count = 0;
      for (const article of articles) {
        article.hidden = Boolean(category && article.dataset.articleCategory!==category);
        if (!article.hidden) count++;
      }
      empty.hidden = count>0;
      status.textContent = count ? count+(count===1?' artikkel':' artikler') : empty.textContent;
    });
  }
  tabs.hidden = false;
}
