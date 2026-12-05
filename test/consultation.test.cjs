const {test} = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/consultation-request.js');
const retired = require('../api/group-application.js');
const valid = {name: 'Preview User', email: 'person@example.invalid', language: 'de', format: 'online'};
function call(fn, body, method='POST', headers={}) {
  const res = {headers:{}, setHeader(k,v){this.headers[k]=v;}, status(s){this.code=s;return this;}, json(o){this.body=o;return this;}};
  return Promise.resolve(fn({body,method,headers:{'content-type': 'application/json', host:'www.kuryazova.de',...headers}},res)).then(()=>res);
}
test('preview never sends mail and validates the booking fields', async () => {
  delete process.env.VERCEL_ENV;
  assert.deepEqual((await call(handler,valid)).body,{success:true,preview:true});
  assert.equal((await call(handler,{...valid,email:'invalid'})).code,400);
  assert.equal((await call(handler,{...valid,language:'unknown'})).code,400);
  assert.equal((await call(handler,valid,'GET')).code,405);
  assert.equal((await call(handler,valid,'POST',{'content-type':'text/plain'})).code,415);
  assert.equal((await call(handler,valid,'POST',{origin:'https://example.invalid'})).code,403);
  assert.equal((await call(retired,{})).code,410);
});
test('production uses the configured inbox and reports provider failure', async t => {
  Object.assign(process.env,{VERCEL_ENV:'production',CONTACT_EMAIL:'bookings@example.invalid',FROM_EMAIL:'sender@example.invalid',RESEND_API_KEY:'synthetic'});
  t.after(()=>{for(const n of ['VERCEL_ENV','CONTACT_EMAIL','FROM_EMAIL','RESEND_API_KEY']) delete process.env[n];});
  const provider = t.mock.method(global,'fetch',async (_url, req)=>{
    const data=JSON.parse(req.body);
    assert.deepEqual(data.to,['bookings@example.invalid']);
    assert.equal(data.reply_to,valid.email);
    assert.ok(!data.text.includes('SHOULD NOT SEND'));
    return {ok:true};
  });
  assert.deepEqual((await call(handler,{...valid, message:'SHOULD NOT SEND'})).body,{success:true});
  assert.equal(provider.mock.callCount(),1);
  provider.mock.mockImplementation(async()=>({ok:false,status:429}));
  assert.equal((await call(handler,valid)).code,502);
  delete process.env.CONTACT_EMAIL;
  assert.equal((await call(handler,valid)).code,503);
});
