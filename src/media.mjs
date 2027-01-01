import approvals from '../content/media-approvals.json' with {type:'json'};

export const approvedStaticMedia = new Set(Object.keys(approvals));
export const mediaPermissions = ['Eget bilde','Skriftlig tillatelse','Lisensiert bilde'];

export const galleryPaths = cars => cars.flatMap(car=>car.gallery?.photos.map(photo=>photo.image) ?? []);

export const imagePaths = data => [
  ...data.cars.map(record=>record.image),
  ...galleryPaths(data.cars),
  ...data.articles.filter(article=>article.published).map(record=>record.image)
].filter(Boolean);

export function publicMediaCatalog(data, allowed) {
  const hideUnapproved = record => record.image && !allowed.has(record.image)
    ? {...record,image:null,imageSource:null}
    : record;
  return {...data,cars:data.cars.map(car=>{
    const visible = hideUnapproved(car);
    if (!car.gallery) return visible;
    const photos = car.gallery.photos.filter(photo=>allowed.has(photo.image));
    return {...visible,gallery:photos.length ? {...car.gallery,photos} : null};
  }),articles:data.articles.map(hideUnapproved)};
}
