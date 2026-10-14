const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, filename);
const { validateTranslationResult } = require('../lib/translation-result.ts');
const source = {title:'Gaming mouse',description:'Wireless',features:'["USB","Lightweight"]'};
test('translations preserve feature structure and discard unexpected fields', () => {
 const result = validateTranslationResult(source,{title:'فأرة ألعاب',description:'لاسلكية',features:'["USB","خفيفة الوزن"]',price:'0'});
 assert.equal(result.title,'فأرة ألعاب'); assert.equal(result.price,undefined); assert.deepEqual(JSON.parse(result.features),['USB','خفيفة الوزن']);
});
test('partial, empty and malformed AI results cannot be applied', () => {
 for (const value of [null,[],{}, {...source,title:''},{...source,features:'USB'}, {...source,features:'[1,2]'}, {...source,features:'[]'}]) assert.throws(()=>validateTranslationResult(source,value));
});
