import { bindSiteMenu, readSavedSelection, showSavedCounts } from './site-navigation.js';

bindSiteMenu();

const finance = document.getElementById('loan-form');
const params = new URLSearchParams(location.search);
const vehicleFinance = finance && params.get('bil');
if (finance && !vehicleFinance) {
  import('./finance-app.js').then(({bindFinance})=>bindFinance({offers:[]},new Map(),params)).catch(()=>{});
}

function restoreSavedNavigation() {
  const {favorites,comparison} = readSavedSelection();
  showSavedCounts(favorites.length,comparison.length);
  if (vehicleFinance || comparison.length) {
    import('./app.js').catch(()=>{});
  }
}

restoreSavedNavigation();
window.addEventListener('pageshow',event=>{
  if (event.persisted) restoreSavedNavigation();
});
