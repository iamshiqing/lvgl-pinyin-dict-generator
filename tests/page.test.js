const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('index.html scripts work from local disk without online services', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const elements = new Map([...html.matchAll(/\bid=(["'])([^"']+)\1/g)].map(([, , id]) => [id, {
        value: '', textContent: '', disabled: false, checked: false, handlers: {},
        addEventListener(event, fn) { this.handlers[event] = fn; }
    }]));
    const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);
    assert.ok(scripts.length >= 4);
    assert.ok(scripts.every(src => !/^https?:|^\/\//.test(src)));
    const element = id => {
        assert.ok(elements.has(id), 'Missing element in index.html: ' + id);
        return elements.get(id);
    };
    let downloads = [];
    let urls = new Map();
    const sandbox = {
        console, location: { protocol: 'file:' }, navigator: { onLine: false },
        Blob, setTimeout: fn => fn(),
        URL: {
            createObjectURL(blob) { const url = 'blob:' + urls.size; urls.set(url, blob); return url; },
            revokeObjectURL() {}
        },
        document: {
            getElementById: element,
            createElement(tag) {
                assert.equal(tag, 'a', 'Offline entry point must never create network script');
                return { click() { downloads.push({ name: this.download, blob: urls.get(this.href) }); }, remove() {} };
            },
            body: { appendChild() {} }
        }
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    for (const src of scripts) vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), sandbox, { filename: src });
    element('dictName').value = 'offline_test';
    element('ranges').value = '0x3400,0x4E00, U+20BB7';
    element('symbols').value = 'ABC123，';
    element('generate').handlers.click();
    assert.match(element('output').textContent, /{ "qiu", "㐀" }/);
    assert.match(element('output').textContent, /{ "yi", "一" }/);
    assert.equal(element('fontOutput').value, '㐀一𠮷ABC123，');
    assert.match(element('status').textContent, /非汉字 7 个/);
    assert.equal(element('comments').hidden, true);
    assert.equal(element('downloadFile').disabled, false);
    element('downloadFile').handlers.click();
    element('downloadFont').handlers.click();
    assert.deepEqual(downloads.map(d => d.name), ['offline_test.c', 'offline_test_font_chars.txt']);
    assert.ok(downloads.every(d => d.blob.size > 0));
    element('ranges').value = '0x110000';
    element('ranges').handlers.input();
    assert.equal(element('downloadFile').disabled, true);
    element('generate').handlers.click();
    assert.match(element('status').textContent, /越界/);
    assert.equal(element('downloadFont').disabled, true);
});
