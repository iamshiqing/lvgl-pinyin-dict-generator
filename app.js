(function () {
    'use strict';
    const byId = id => document.getElementById(id);
    const output = byId('output');
    const fontOutput = byId('fontOutput');
    const status = byId('status');
    let latest = null;

    function invalidate(message = '（参数已更改，请重新生成）') {
        latest = null;
        output.textContent = message;
        fontOutput.value = '';
        status.textContent = '';
        for (const id of ['copyOutput', 'downloadFile', 'downloadFont']) byId(id).disabled = true;
    }

    function generate() {
        invalidate('（正在生成）');
        try {
            if (!window.DictGenerator || !window.pinyinPro || !window.UNIHAN_MANDARIN) {
                throw new Error('本地字典未加载，请保留完整项目目录。');
            }
            latest = window.DictGenerator.generate({
                dictName: byId('dictName').value,
                ranges: byId('ranges').value,
                symbols: byId('symbols').value,
                multiple: byId('multiple').checked,
                pinyin: window.pinyinPro.pinyin,
                fallback: window.UNIHAN_MANDARIN,
                frequency: window.HZ_FREQ_ORDER || []
            });
            output.textContent = latest.code || '（没有可用的拼音候选，已禁用 C 字典下载）';
            fontOutput.value = latest.fontChars;
            byId('copyOutput').disabled = !latest.code;
            byId('downloadFile').disabled = !latest.code;
            byId('downloadFont').disabled = !latest.fontChars;
            const note = ['选中 ' + latest.count + ' 个字符 · 已收录 ' + latest.mapped + ' 个汉字 · ' + latest.entries.length + ' 个拼音条目'];
            if (latest.nonHan.length) note.push('非汉字 ' + latest.nonHan.length + ' 个（仅字体字符集；请使用 LVGL 英文/数字/符号键盘输入）。');
            if (latest.supplementary.length) note.push('四字节汉字 ' + latest.supplementary.length + ' 个（仅字体字符集；旧版 100ask 候选不兼容）。');
            if (latest.unmapped.length) note.push('未找到拼音 ' + latest.unmapped.length + ' 个（仅字体字符集）：' + latest.unmapped.slice(0, 20).join(' ') + (latest.unmapped.length > 20 ? '…' : ''));
            status.textContent = note.join('\n');
        } catch (error) {
            invalidate('（生成失败，请修改参数）');
            status.textContent = error.message;
        }
    }

    function download(text, name) {
        const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function copyOutput() {
        if (!latest || !latest.code) return;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(latest.code);
            } else {
                const text = document.createElement('textarea');
                text.value = latest.code;
                document.body.appendChild(text);
                text.select();
                let ok;
                try { ok = document.execCommand('copy'); }
                finally { text.remove(); }
                if (!ok) throw new Error('Clipboard unavailable');
            }
            status.textContent += '\n已复制 C 字典。';
        } catch {
            status.textContent += '\n无法访问剪贴板，请手动复制或下载 C 文件。';
        }
    }

    for (const id of ['dictName', 'ranges', 'symbols', 'multiple']) byId(id).addEventListener('input', () => invalidate());
    byId('generate').addEventListener('click', generate);
    byId('copyOutput').addEventListener('click', copyOutput);
    byId('downloadFile').addEventListener('click', () => {
        if (latest && latest.code) download(latest.code, latest.name + '.c');
    });
    byId('downloadFont').addEventListener('click', () => {
        if (latest && latest.fontChars) download(latest.fontChars, latest.name + '_font_chars.txt');
    });

    // Optional online features never block local dictionary generation.
    if (location.protocol !== 'file:' && navigator.onLine !== false) {
        const comments = document.createElement('script');
        comments.src = 'https://utteranc.es/client.js';
        comments.setAttribute('repo', 'iamshiqing/lvgl-pinyin-dict-generator');
        comments.setAttribute('issue-term', 'pathname');
        comments.setAttribute('theme', 'github-light');
        comments.crossOrigin = 'anonymous';
        comments.async = true;
        byId('comments').appendChild(comments);
        const stats = document.createElement('script');
        stats.async = true;
        stats.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
        document.body.appendChild(stats);
    } else {
        byId('busuanzi_value_page_pv').textContent = '离线不可用';
        byId('comments').hidden = true;
    }
})();
