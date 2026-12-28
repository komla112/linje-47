import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from '../build.mjs';

test('editor saves an article and publishes only the photo it uses',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'bilguide-editor-'));
  try {
    await Promise.all(['content','public','src','studio','build.mjs','server.mjs','package.json'].map(file=>cp(join(root,file),join(folder,file),{recursive:true})));
    const { handleRequest } = await import(pathToFileURL(join(folder,'server.mjs')).href);
    async function send(path,data,contentType='application/json') {
      const request = {
        url:path,
        method:data?'POST':'GET',
        headers:{host:'127.0.0.1:4311',origin:'http://127.0.0.1:4311','content-type':contentType},
        async *[Symbol.asyncIterator](){ if(data) yield Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data)); }
      };
      let status,body;
      const response={setHeader(){},writeHead(code){status=code;},end(content){body=content;}};
      await handleRequest(request,response);
      return { status,body };
    }
    const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==','base64');
    const upload = await send('/studio/api/image',picture,'image/png');
    assert.equal(upload.status,201);
    const {path:image} = JSON.parse(upload.body);
    assert.deepEqual((await send('/studio'+image)).body,picture);
    const invalid = await send('/studio/api/image',Buffer.from('<svg></svg>'),'image/png');
    assert.equal(invalid.status,422);
    const start=JSON.parse((await send('/studio/api/draft')).body);
    const draft=structuredClone(start.data);
    const sources=draft.articles[0].sources;
    draft.articles.push({...draft.articles[0],id:'redigeringstest',title:'En redigert nyhet',published:false,image,sources:[]});
    const saved=await send('/studio/api/draft',{data:draft,revision:start.revision});
    assert.equal(saved.status,200);
    const { revision }=JSON.parse(saved.body);
    const previous=JSON.parse(await readFile(join(folder,'content/catalog.json'),'utf8'));
    assert.ok(!previous.articles.some(article=>article.id==='redigeringstest'));
    const stale=await send('/studio/api/publish',{data:draft,revision:start.revision});
    assert.equal(stale.status,409);
    const draftBuild=await send('/studio/api/publish',{data:draft,revision});
    assert.equal(draftBuild.status,200);
    await assert.rejects(stat(join(folder,'dist',image)),{code:'ENOENT'});
    draft.articles.at(-1).published=true;
    const publishRequest={data:draft,revision:JSON.parse(draftBuild.body).revision};
    const unsourced=await send('/studio/api/publish',publishRequest);
    assert.equal(unsourced.status,422);
    assert.match(JSON.parse(unsourced.body).message,/legg til minst én kilde før publisering/);
    assert.equal((await send('/nyheter/redigeringstest/')).status,404);
    draft.articles.at(-1).sources=sources;
    const published=await send('/studio/api/publish',publishRequest);
    assert.equal(published.status,200);
    const page=await send('/nyheter/redigeringstest/');
    assert.equal(page.status,200);
    assert.match(page.body.toString(),/En redigert nyhet/);
    assert.deepEqual((await send(image)).body,picture);
    const missing=await send('/mangler/');
    assert.equal(missing.status,404);
  } finally { await rm(folder,{recursive:true,force:true}); }
});
