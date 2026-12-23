const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../dict-generator.js');
const { pinyin } = require('../vendor/pinyin-pro-3.18.2.js');
const fallback = require('../vendor/unihan-mandarin-17.0.0.js');
const generate = options => core.generate({ pinyin, fallback, ...options });

test('standard input preserves C dictionary structure and terminator', () => {
    const r = generate({ ranges: '0x4E00', dictName: 'example' });
    assert.equal(r.code, 'lv_100ask_pinyin_dict_t example[] = {\n    { "yi", "一" },\n    { NULL, NULL }\n};');
});
test('Extension A uses official Unihan fallback where pinyin-pro has no reading', () => {
    const r = generate({ ranges: '0x3400-0x3405' });
    assert.ok(r.entries.some(([py, chars]) => py === 'qiu' && chars.includes('㐀')));
    assert.ok(r.mapped > 0);
    assert.equal(r.count, 6);
    assert.equal(r.mapped + r.unmapped.length, 6);
});
test('ASCII, punctuation and supplementary characters export to font only', () => {
    const r = generate({ ranges: 'U+4E00, U+20BB7', symbols: 'A1，！𠮷A' });
    assert.equal(r.fontChars, '一𠮷A1，！');
    assert.deepEqual(r.nonHan, ['A', '1', '，', '！']);
    assert.deepEqual(r.supplementary, ['𠮷']);
    assert.doesNotMatch(r.code, /𠮷|A1|，|！/);
    for (const [, candidates] of r.entries) for (const ch of candidates) assert.equal(Buffer.byteLength(ch, 'utf8'), 3);
});
test('multiple readings are optional and share deduplicated candidate data', () => {
    const single = generate({ symbols: '行行' });
    const multi = generate({ symbols: '行行', multiple: true });
    assert.equal(single.mapped, 1);
    assert.equal(single.entries.length, 1);
    assert.ok(multi.entries.some(([py, chars]) => py === 'hang' && chars === '行'));
    assert.ok(multi.entries.some(([py, chars]) => py === 'xing' && chars === '行'));
});
test('ü is normalized to v including lve and nve', () => {
    const r = generate({ symbols: '绿略女虐', multiple: true });
    const entries = Object.fromEntries(r.entries);
    assert.ok(entries.lv.includes('绿'));
    assert.ok(entries.lve.includes('略'));
    assert.ok(entries.nv.includes('女'));
    assert.ok(entries.nve.includes('虐'));
    assert.equal(core.normalizePinyin('lǜ'), 'lv');
});
test('font-only request cannot emit an unsafe empty dictionary', () => {
    const r = generate({ symbols: 'A1，𠮷' });
    assert.equal(r.code, '');
    assert.equal(r.mapped, 0);
    assert.equal(r.fontChars, 'A1，𠮷');
});
test('overlapping ranges and extra characters deduplicate; controls and surrogates are skipped', () => {
    const r = generate({ ranges: '0x4E00-0x4E01,0x4E01，U+D800-U+D801,U+000A', symbols: '一丁\n' });
    assert.equal(r.count, 2);
    assert.equal(r.fontChars, '一丁');
});
test('invalid ranges and excessive requests are rejected', () => {
    for (const ranges of ['garbage', '0x4E00-0x3400', 'U+110000', '0x0-0x10FFFF', '0x4E00-junk']) {
        assert.throws(() => generate({ ranges }));
    }
    assert.throws(() => generate({ symbols: '一'.repeat(100001) }));
});
test('invalid and reserved C identifiers cannot be exported', () => {
    for (const dictName of ['a-b', '1test', 'x[]', 'int', 'NULL', '__test']) assert.throws(() => generate({ dictName, symbols: '一' }));
});
test('frequency order dominates Unicode order and results are deterministic', () => {
    const opts = { symbols: '已以一', frequency: [{ char: '以', order: 2 }, { char: '一', order: 1 }] };
    const a = generate(opts);
    const b = generate({ ...opts, symbols: '一以已' });
    assert.equal(a.code, b.code);
    assert.ok(Object.fromEntries(a.entries).yi.startsWith('一以'));
});
test('default range contains thousands of valid legacy candidates and ordered keys', () => {
    const r = generate({ ranges: '0x4E00-0x9FA5' });
    assert.ok(r.mapped > 18000);
    const keys = r.entries.map(([py]) => py);
    assert.deepEqual(keys, [...keys].sort());
    for (const [, chars] of r.entries) assert.equal(Buffer.byteLength(chars, 'utf8'), [...chars].length * 3);
});
