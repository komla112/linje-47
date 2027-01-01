import { bindSiteMenu, deferCarTools, restoreCarSelection } from './site-navigation.js';
import { bindVehiclePurchase } from './vehicle-tools.js';

const page = document.querySelector('.vehicle-page');
bindSiteMenu();
bindVehiclePurchase(page,url=>history.replaceState(history.state,'',url));
restoreCarSelection(page);
if (page) deferCarTools(page);
window.addEventListener('pageshow',event=>{
  if (event.persisted) restoreCarSelection(page);
});
