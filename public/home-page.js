import { bindSiteMenu, deferCarTools, readSavedSelection, showSavedCounts } from './site-navigation.js';

bindSiteMenu();

const loadTools = deferCarTools(document.getElementById('featured-cars'));

const search = document.getElementById('hero-q');
search.addEventListener('focus',loadTools);
search.addEventListener('input',loadTools);

function restoreHomeSelection() {
  const {favorites,comparison} = readSavedSelection();
  showSavedCounts(favorites.length,comparison.length);
  for (const button of document.querySelectorAll('#featured-cars [data-fav]')) {
    button.setAttribute('aria-pressed',favorites.includes(button.dataset.fav));
  }
  if (comparison.length || document.activeElement===search) loadTools();
}

restoreHomeSelection();
window.addEventListener('pageshow',event=>{
  if (event.persisted) restoreHomeSelection();
});
