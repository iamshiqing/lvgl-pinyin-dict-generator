# LVGL Pinyin Dictionary Generator / LVGL 拼音字典生成器

[![License](https://img.shields.io/github/license/iamshiqing/lvgl-pinyin-dict-generator.svg)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/demo-online-blue)](https://iamshiqing.github.io/lvgl-pinyin-dict-generator)
[![Stars](https://img.shields.io/github/stars/iamshiqing/lvgl-pinyin-dict-generator.svg?style=social)](https://github.com/iamshiqing/lvgl-pinyin-dict-generator/stargazers)
[![GitHub issues](https://img.shields.io/github/issues/iamshiqing/lvgl-pinyin-dict-generator.svg)](https://github.com/iamshiqing/lvgl-pinyin-dict-generator/issues)


> 🌐 A web-based tool for generating LVGL-compatible Pinyin dictionaries.  
> 🌏 一个用于生成 **LVGL 拼音字典** 的纯前端网页工具。

---

## 📖 Introduction | 简介

**LVGL Pinyin Dictionary Generator** 是一个纯前端网页工具，用于为 [LVGL](https://lvgl.io) 的中文输入法控件（如 `lv_100ask_pinyin_ime`）生成兼容的拼音字典文件（`.c` 格式）。  
无需服务器或在线依赖。将完整项目下载并解压后，直接打开 index.html 即可离线生成字典。

你只需输入字典名、Unicode 范围、额外汉字，即可一键生成可直接编译到 LVGL 工程中的 C 源文件。

---

## 🚀 Online Demo | 在线演示

👉 [https://iamshiqing.github.io/lvgl-pinyin-dict-generator](https://iamshiqing.github.io/lvgl-pinyin-dict-generator)

无需安装任何依赖，直接打开网页即可使用。

---

## 🧩 Features | 功能特性

| 功能 / Feature | 描述 / Description |
|----------------|--------------------|
| 🌈 图形化生成 | 可视化配置 LVGL 拼音字典 |
| ⚙️ 自动拼音匹配 | 基于本地 [pinyin-pro](https://github.com/zh-lx/pinyin-pro) 与 Unicode Unihan 补充读音 |
| 🔠 多范围支持 | 支持多个 Unicode 段（包括扩展 A 区）和附加字符，自动去重 |
| 🧩 内置字频排序 | 每个拼音对应的汉字按内置字频排序，高频字排在前，可随时升级字频表 |
| 💾 一键下载 | 导出 C 拼音字典和 UTF-8 字体字符集 TXT |
| 💻 离线可用 | 核心脚本和读音数据已随仓库提供；离线模式不加载评论/统计 |
| 🧱 兼容目标 | 保留旧版 `lv_100ask_pinyin_dict_t` 输出结构；候选限定为三字节 UTF-8 汉字 |

---

## 📄 Usage | 使用方法

### 1️⃣ 打开网页
访问：  
[https://iamshiqing.github.io/lvgl-pinyin-dict-generator](https://iamshiqing.github.io/lvgl-pinyin-dict-generator)

### 2️⃣ 输入参数
- **字典名 / Dict Name**：生成的数组名（如 `my_pinyin_dict`）  
- **Unicode 范围 / Range**：例如 `0x4E00-0x9FA5,0x3400-0x4DBF,U+0020-U+007E`。支持十六进制的单个码点与区间（`0x` / `U+` 前缀）。
- **附加符号 / Extra Symbols**：自定义字符（如 “你好世界ABC123，！”）。
- **多音字 / Polyphonic characters**：可选收录 pinyin-pro 能识别的多个读音，默认关闭以控制嵌入式词库体积。

### 3️⃣ 点击生成
点击「生成字典」即可生成结果。

### 4️⃣ 下载文件
点击「下载 .c 文件」保存拼音字典，或点击「下载字符集 .txt」导出完整字符集，用于 LVGL 字体转换工具。无拼音候选时仅允许导出字符集。

> **关于 Issue #2 的字母、数字和标点：** lv_100ask_pinyin_ime 的旧版候选读取实现按每个字符三字节处理。直接把 ASCII 或四字节扩展汉字混入候选字符串可能导致错误读取，因此这些字符只进入字体字符集，非汉字通过 LVGL 自带英文、数字/符号键盘输入。未找到读音的汉字也会保留在字符集中，页面会说明未进入字典的原因。字体文件本身仍需包含相应字形。

> For older 100ask Pinyin IME implementations, candidate strings are limited to three-byte UTF-8 Han characters. Non-Han symbols and supplementary ideographs are retained in the font charset, not the Pinyin dictionary. Use the keyboard modes for English, numbers and symbols. Check the dictionary lookup behavior of your actual LVGL/100ask version before deploying a very sparse custom range.

### 5️⃣ 集成 LVGL
将 `.c` 文件添加到你的 LVGL 工程中：

```c
#include "my_pinyin_dict.c"
lv_100ask_pinyin_ime_set_dict(ime, my_pinyin_dict);
```
---

## Development / 开发与测试

项目无需构建工具。使用 Node.js 20+ 运行回归测试：

```sh
node --test tests/*.test.js
```

生成器的纯函数位于 dict-generator.js，页面交互位于 app.js。pinyin-pro 3.18.2 和 Unicode 17.0.0 Unihan kMandarin 数据已固定版本并随项目分发，许可证详见 vendor 目录。补充读音可用 `python3 scripts/build-unihan.py /path/to/Unihan.zip` 重新生成（[官方 Unihan 数据](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip)）。

The bundled Mandarin data is used only when pinyin-pro has no supported reading. It does not promise that all Han characters have a Mandarin reading or that all fonts contain every glyph. The code deliberately excludes supplementary-plane Han from the legacy C dictionary.

## 🌟 Acknowledgements / 致谢

感谢所有为本项目提供灵感与支持的开源项目与社区。

### 💡 Open Source Projects | 开源项目

- [**LVGL**](https://lvgl.io)  
  高性能嵌入式图形界面库，为本项目提供了拼音输入法控件（`lv_100ask_pinyin_ime`）的使用场景。

- [**pinyin-pro**](https://github.com/zh-lx/pinyin-pro)  
  一个优秀的 JavaScript 拼音解析库，提供了高准确度的汉字转拼音功能。


### ❤️ Community | 社区

感谢开源社区的持续贡献与精神支持。  
你的每一个 Star、Fork、或建议，都是本项目前进的动力。
 


