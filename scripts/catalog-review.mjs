import { readFile } from 'node:fs/promises';
import { readCatalog } from '../build.mjs';
import { catalogReview, carTitle, marketPrice, normalize, today } from '../public/core.js';
import { approvedStaticMedia, imagePaths } from '../src/media.mjs';

const data=await readCatalog();
const date=today();
const review=catalogReview(data,date);
const pictures=new Set(imagePaths(data));
const snapshot=JSON.parse(await readFile(new URL('../content/market-coverage.json',import.meta.url),'utf8'));
const modelKey=(brand,model)=>`${normalize(brand)}:${normalize(model)}`;
const models=new Set(data.cars.map(car=>modelKey(car.brand,car.model)));
const available=new Set(data.cars.filter(car=>['Oppført for salg','Lagerbil'].includes(car.availability))
  .filter(car=>car.availability!=='Lagerbil' || marketPrice(car,data.offers,date).value!=null)
  .map(car=>modelKey(car.brand,car.model)));
const missing=snapshot.models.filter(({brand,model,catalogModels})=>
  !(catalogModels || [model]).some(name=>available.has(modelKey(brand,name))));
const report={
  date,
  brands:new Set(data.cars.map(car=>normalize(car.brand))).size,
  models:models.size,
  variants:data.cars.length,
  marketCoverage:{period:snapshot.period,source:snapshot.source,total:snapshot.models.length,covered:snapshot.models.length-missing.length,missing},
  basePricesToVerify:data.cars.filter(car=>!car.verified).length,
  currentPricesToConfirm:data.cars.filter(car=>!marketPrice(car,data.offers,date).verified).length,
  activeOffers:review.liveOffers.length,
  activeOffersToVerify:review.liveOffers.filter(offer=>!offer.verified).length,
  offersToReview:review.offers.map(({id,title,end,verified,source})=>({id,title,end,verified:!!verified,source})),
  carsToReview:review.cars.map(({id,brand,model,trim,checked,priceUntil,source,maker})=>
    ({id,name:carTitle({brand,model})+' · '+trim,checked,priceUntil,source,maker})),
  unpublishedImages:[...pictures].filter(path=>!approvedStaticMedia.has(path)).sort()
};
if (process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
else {
  console.log('Katalogkontroll '+date);
  console.log(`${report.brands} merker, ${report.models} modeller og ${report.variants} varianter.`);
  console.log(`${report.marketCoverage.covered} av ${report.marketCoverage.total} modeller på OFVs registreringsliste for ${report.marketCoverage.period} har en variant oppført for salg eller på lager i guiden.`);
  for (const entry of missing) console.log(`Mangler: ${entry.brand} ${entry.model}${entry.note ? '. '+entry.note : '.'}`);
  console.log(`${report.basePricesToVerify} grunnpriser til kildekontroll. ${report.currentPricesToConfirm} aktuelle priser må bekreftes.`);
  console.log(`${report.activeOffers} aktive tilbud. ${report.activeOffersToVerify} mangler bekreftede vilkår. ${report.offersToReview.length} til oppfølging.`);
  console.log(report.unpublishedImages.length+' lokale bilder holdes utenfor Cloudflare-bygget i påvente av dokumentert bruksrett.');
}
