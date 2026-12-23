/* Shared browser/Node core for LVGL's legacy 3-byte UTF-8 Pinyin IME. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.DictGenerator = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const MAX_INPUT = 100000;
    const C_KEYWORDS = new Set(('auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Alignas _Alignof _Atomic _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local alignas alignof bool constexpr false nullptr static_assert thread_local true typeof typeof_unqual').split(' '));
    const isHan = ch => /\p{Unified_Ideograph}/u.test(ch) || ch === '\u3007' || /[\uF900-\uFAFF]/u.test(ch);
    // Line breaks/tabs are separators; control characters and unpaired surrogates are not font glyphs.
    const printable = ch => !/[\p{Cc}\p{Cs}]/u.test(ch);
    function parseRanges(text) {
        const points = new Set();
        let scanned = 0;
        for (const raw of String(text || '').split(/[,，;；\n]+/)) {
            const token = raw.trim();
            if (!token) continue;
            const match = token.match(/^(?:0x|U\+)([0-9a-f]{1,6})(?:\s*-\s*(?:0x|U\+)([0-9a-f]{1,6}))?$/i);
            if (!match) throw new Error('无效 Unicode 范围：' + token + '（例如 0x4E00-0x9FFF）');
            const start = Number.parseInt(match[1], 16);
            const end = Number.parseInt(match[2] || match[1], 16);
            if (start > 0x10FFFF || end > 0x10FFFF || end < start) throw new Error('Unicode 范围越界或起止颠倒：' + token);
            scanned += end - start + 1;
            if (scanned > MAX_INPUT) throw new Error('单次处理不得超过 100,000 个码点，请缩小范围。');
            for (let cp = start; cp <= end; cp++) {
                if (cp >= 0xD800 && cp <= 0xDFFF) continue;
                const ch = String.fromCodePoint(cp);
                if (printable(ch)) points.add(ch);
            }
        }
        return points;
    }
    function normalizePinyin(value) {
        return String(value).toLowerCase().normalize('NFD').replace(/u\u0308/g, 'v').replace(/\p{M}/gu, '');
    }
    function getReadings(ch, pinyin, fallback, multiple) {
        const result = pinyin(ch, { toneType: 'none', multiple, type: 'array', v: true });
        const valid = values => [...new Set(values.filter(value => typeof value === 'string').map(normalizePinyin).filter(py => /^[a-z]{1,8}$/.test(py) && !/^[iuv]/.test(py)))];
        let readings = valid(Array.isArray(result) ? result : [result]);
        if (!readings.length) readings = valid(fallback[ch] || []);
        return multiple ? readings : readings.slice(0, 1);
    }
    function generate({ dictName = '', ranges = '', symbols = '', multiple = false, pinyin, fallback = {}, frequency = [] } = {}) {
        const name = String(dictName).trim() || 'your_pinyin_dict';
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || C_KEYWORDS.has(name) || name === 'NULL' || name === 'lv_100ask_pinyin_dict_t' || /^__|^_[A-Z]/.test(name)) throw new Error('字典名称必须为有效且非保留的 C 标识符。');
        if (typeof pinyin !== 'function') throw new Error('拼音库加载失败，请检查 vendor 目录。');
        const chars = parseRanges(ranges);
        let scannedSymbols = 0;
        for (const ch of String(symbols)) {
            if (++scannedSymbols > MAX_INPUT) throw new Error('附加字符长度超过 100,000 上限。');
            if (printable(ch)) chars.add(ch);
            if (chars.size > MAX_INPUT) throw new Error('字符数量超过 100,000 上限。');
        }
        const freq = new Map(frequency.map(item => [item.char, item.order]));
        const dict = new Map();
        const mapped = new Set();
        const nonHan = [], supplementary = [], unmapped = [];
        for (const ch of chars) {
            if (!isHan(ch)) { nonHan.push(ch); continue; }
            // lv_100ask_pinyin_ime counts/copies exactly 3 UTF-8 bytes per candidate.
            if (ch.codePointAt(0) > 0xFFFF) { supplementary.push(ch); continue; }
            const readings = getReadings(ch, pinyin, fallback, multiple);
            if (!readings.length) { unmapped.push(ch); continue; }
            mapped.add(ch);
            for (const py of readings) {
                if (!dict.has(py)) dict.set(py, []);
                dict.get(py).push(ch);
            }
        }
        // Keep initial letters contiguous and order readings predictably.
        const entries = [...dict].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([py, list]) => {
            list.sort((a, b) => (freq.get(a) ?? Infinity) - (freq.get(b) ?? Infinity) || a.codePointAt(0) - b.codePointAt(0));
            return [py, list.join('')];
        });
        // An empty dictionary is unsafe in older 100ask IME implementations.
        const code = entries.length ? 'lv_100ask_pinyin_dict_t ' + name + '[] = {\n' + entries.map(([py, list]) => '    { "' + py + '", "' + list + '" },').join('\n') + '\n    { NULL, NULL }\n};' : '';
        return { name, code, entries, fontChars: [...chars].join(''), count: chars.size, mapped: mapped.size, nonHan, supplementary, unmapped };
    }
    return { parseRanges, generate, normalizePinyin };
});
