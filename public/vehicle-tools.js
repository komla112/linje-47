import { carOffers, marketPrice } from './core.js';
import { purchaseOwnershipLink, purchaseSelection, writePurchaseSelection } from './purchase.js';
import { purchaseSummary } from './view.js';

export function bindVehiclePurchase(page, setUrl) {
  if (!page || page.dataset.purchaseBound) return;
  const data = JSON.parse(page.querySelector('#vehicle-purchase-data').textContent);
  const {car} = data;
  const form = page.querySelector('#car-purchase');
  const summary = page.querySelector('#purchase-summary');
  const hint = page.querySelector('#purchase-input-hint');
  const costLink = page.querySelector('.vehicle-cost-link');
  const selection = purchaseSelection(car,new URLSearchParams(location.search));
  const price = marketPrice(car,data.offers);
  const rates = carOffers(data,car.id).filter(offer=>offer.kind==='Rente');
  const rate = rates.find(offer=>offer.verified) || rates[0];
  page.dataset.purchaseBound = 'true';

  for (const input of form.elements) {
    if (input.tagName!=='INPUT') continue;
    input.disabled = false;
    if (input.type==='checkbox') input.checked = selection.equipment.some(item=>item.id===input.value);
  }
  form.elements.tillegg.value = selection.additional??'';
  form.elements.levering.value = selection.delivery??'';
  form.querySelector('details').open = selection.additional!=null || selection.delivery!=null;

  function renderPurchase() {
    const current = purchaseSelection(car,new FormData(form));
    summary.innerHTML = purchaseSummary(car,price,rate,current);
    costLink.setAttribute('href',purchaseOwnershipLink(car,price.value==null ? null : current));
    const url = new URL(location.href);
    writePurchaseSelection(url.searchParams,current);
    if (url.href!==location.href) setUrl(url);
  }
  form.addEventListener('submit',event=>event.preventDefault());
  page.addEventListener('input',event=>{
    if (event.target.form!==form) return;
    hint.hidden = form.checkValidity();
    if (hint.hidden) renderPurchase();
  });
  renderPurchase();
}
