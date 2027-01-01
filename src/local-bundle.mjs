export function localBundle(name, code, resolveImport = name => name) {
  const exports = [...code.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(match => match[1]);
  const source = code
    .replace(/^import (\{[^}]+\}) from '([^']+)';$/gm, (_, bindings, path) =>
      'const ' + bindings.replace(/\s+as\s+/g, ': ') + ' = modules[' + JSON.stringify(resolveImport(path)) + '];')
    .replace(/^export /gm, '');
  if (/^(?:export|import) /m.test(source)) throw new Error('Cannot bundle module: ' + name);
  return 'modules[' + JSON.stringify(name) + '] = (()=>{\n' + source + '\nreturn {' + exports.join(',') + '};\n})();\n';
}
