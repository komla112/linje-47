import approvals from '../content/media-approvals.json' with {type:'json'};

export const approvedStaticMedia = new Set(Object.keys(approvals));
export const mediaPermissions = ['Eget bilde','Skriftlig tillatelse','Lisensiert bilde'];

export const imagePaths = data => [
  ...data.cars.map(record=>record.image),
  ...data.articles.filter(article=>article.published).map(record=>record.image)
].filter(Boolean);

export function publicMediaCatalog(data, allowed) {
  const hideUnapproved = record => record.image && !allowed.has(record.image)
    ? {...record,image:null,imageSource:null}
    : record;
  return {...data,cars:data.cars.map(hideUnapproved),articles:data.articles.map(hideUnapproved)};
}
