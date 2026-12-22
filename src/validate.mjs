import { existsSync } from 'node:fs';
import { validateCatalog } from './catalog.mjs';

export function validate(data, publicDir) {
  return validateCatalog(data, path => existsSync(publicDir + path));
}
