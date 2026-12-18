// Offline: no real config, wallet, requests or model generation.
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'polli-cost-fixture-'));
const envKeys = ['HOME','USERPROFILE','APPDATA','XDG_CONFIG_HOME','XDG_DATA_HOME','OPENCODE_CONFIG_DIR','OPENCODE_AUTH','OPENCODE_CONFIG','POLLINATIONS_API_KEY'];
const previous = Object.fromEntries(envKeys.map(key => [key,process.env[key]]));
Object.assign(process.env,{HOME:tmp,USERPROFILE:tmp,APPDATA:tmp,XDG_CONFIG_HOME:tmp,XDG_DATA_HOME:tmp,OPENCODE_CONFIG_DIR:tmp});
for (const key of ['OPENCODE_AUTH','OPENCODE_CONFIG','POLLINATIONS_API_KEY']) delete process.env[key];
after(() => {
    for (const key of envKeys) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
    }
    rmSync(tmp, {recursive:true, force:true});
});
const { catalogQuote, safetyReserve, tokenPriced } = await import('../../dist/tools/pollinations/cost-quote.js');
const { mapRawToModel } = await import('../../dist/server/models/fetcher.js');
const { ModelRegistry, ModelRegistryImpl } = await import('../../dist/server/models/cache.js');
const { checkCostControl, getPendingRequest } = await import('../../dist/tools/pollinations/cost-guard.js');
const { getConfigDir, saveConfig } = await import('../../dist/server/config.js');
saveConfig({lang:'en', enablePaidTools:true, costConfirmationRequired:false});
const { estimateImageCost } = await import('../../dist/tools/pollinations/shared.js');
const formats = {gif:{mode:'selectable',frame_defaults:{frame_count:8, frame_duration_ms:120}}};
const fixed = mapRawToModel({id:'fixture',type:'image',flat_rate:true,output_formats:formats,
    pricing:{currency:'pollen',completionImageTokens:'0.004'},required_safety:[]},'image',0.001);
let model = fixed;
ModelRegistry.getByNameOrAlias = () => model;
ModelRegistry.isReady = () => true;

test('fresh normalized catalog retains billing mode, safety list and output formats; old cache is not trusted', () => {
    assert.equal(fixed.flat_rate,true); assert.deepEqual(fixed.required_safety,[]); assert.deepEqual(fixed.output_formats,formats);
    assert.equal(mapRawToModel({id:'fixture',flat_rate:'yes'},'image').flat_rate,undefined);
    const dir = getConfigDir(); mkdirSync(dir,{recursive:true}); const file = path.join(dir,'pollinations_models_cache.json');
    writeFileSync(file,JSON.stringify({timestamp:Date.now(),models:[{name:'old'}]}));
    assert.equal(new ModelRegistryImpl().isReady(),false);
    writeFileSync(file,JSON.stringify({schema:2,timestamp:Date.now(),models:[fixed]}));
    assert.equal(new ModelRegistryImpl().isReady(),true);
});
test('flat rates override historical means; legacy token pricing remains distinct', () => {
    assert.equal(tokenPriced(fixed),false);
    assert.equal(estimateImageCost('fixture'),0.004);
    assert.equal(catalogQuote(fixed,{},0.25).guardEstimate,0.004);
    assert.equal(tokenPriced({...fixed, flat_rate:false}),true);
    assert.equal(catalogQuote({...fixed,flat_rate:false},{},0.2).guardEstimate,0.2*3);
});
test('mandatory safety reserves use a single charge per group and include blocked input', () => {
    assert.equal(safetyReserve(undefined),0); assert.equal(safetyReserve([]),0);
    assert.equal(safetyReserve(['privacy','secrets','secrets']),0.005);
    assert.equal(safetyReserve(['sexual','violence']),0.0075);
    assert.equal(safetyReserve(['shield']),0.0075);
    assert.equal(safetyReserve(['secrets','violence','shield']),0.02);
    assert.equal(safetyReserve(['new-category']),null);
    assert.equal(safetyReserve('secrets'),null);
    assert.equal(safetyReserve(null),null);
});
test('separate fees count toward threshold and remain enforced when replaying confirmations', () => {
    model={...fixed,required_safety:['sexual','shield']};
    try {
        const args = {prompt:'short'};
        const check=checkCostControl('polli_gen_image',args,'fixture',0,'image',{costLimit:0.017,confirmationRequired:true});
        assert.equal(check.allowed,false); assert.equal(check.confirmationRequired,true);
        assert.ok(Math.abs(getPendingRequest(check.pendingRequestId).estimatedCost-0.019)<1e-12);
        const signed={...args,[Symbol.for('polli_confirmed')]:true,[Symbol.for('polli_approved_cost')]:0.01};
        assert.equal(checkCostControl('polli_gen_image',signed,'fixture',0).allowed,false);
        signed[Symbol.for('polli_approved_cost')]=0.019;
        assert.equal(checkCostControl('polli_gen_image',signed,'fixture',0).allowed,true);
        assert.equal(checkCostControl('polli_gen_image',signed,'fixture',0,'image',{enablePaidTools:false}).allowed,false);
    } finally {model=fixed;}
});
test('variable GIF and unsupported adjustments require explicit unbounded confirmation, never a zero quote', () => {
    const args={output_format:'gif'};
    const result=checkCostControl('polli_gen_image',args,'fixture',0.004,'image',{confirmationRequired:false});
    assert.equal(result.allowed,false); assert.equal(result.confirmationRequired,true);
    assert.equal(result.estimate,null); assert.equal(getPendingRequest(result.pendingRequestId).estimatedCost,null);
    const paid={...args,[Symbol.for('polli_confirmed')]:true,[Symbol.for('polli_approved_cost')]:null};
    assert.equal(checkCostControl('polli_gen_image',paid,'fixture',0.004).allowed,true);
    assert.equal(checkCostControl('polli_gen_image',paid,'fixture',0.004,'image',{costLimit:0.5}).allowed,false);
    for (const extra of [{pricing_adjustments:[{price:'0.4'}]},{pricing_variants:[{name:'long'}]},
       {pricing_units:{completionImageTokens:{unit:'megapixel'}}},{pricing:{currency:'pollen'}},
       {pricing:{currency:'pollen',completionImageTokens:'invalid'}}]) {
        assert.equal(catalogQuote({...fixed,...extra},{},0).guardEstimate,null);
    }
});
test('unknown required safety blocks even with approval; unknown image or zero price is not free', () => {
    const approved = {[Symbol.for('polli_confirmed')]:true,[Symbol.for('polli_approved_cost')]:null};
    model={...fixed, required_safety:['future_check']};
    try {assert.equal(checkCostControl('polli_gen_image',approved,'fixture',0.004).allowed,false);}
    finally {model=fixed;}
    model=undefined;
    try {const r=checkCostControl('polli_gen_image',{},'missing',0.0002);assert.equal(r.estimate,null);assert.equal(r.allowed,false);}
    finally {model=fixed;}
    assert.equal(catalogQuote({...fixed,pricing:{currency:'pollen',completionImageTokens:'0'}},{},0).guardEstimate,0);
});
