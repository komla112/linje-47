import { bindNewsCategories, bindSiteMenu, deferCarTools, restoreCarSelection } from './site-navigation.js';

bindSiteMenu();
bindNewsCategories();

const cards = document.getElementById('article-cars');
if (cards) deferCarTools(cards);

restoreCarSelection(cards);
window.addEventListener('pageshow',event=>{
  if (event.persisted) restoreCarSelection(cards);
});
