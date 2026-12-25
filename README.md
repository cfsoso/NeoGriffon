# NeoGriffon（当前版本：1.31）

# NeoGriffon

用现代 Chromium 内核重写的 BlueGriffon 式所见即所得 HTML 编辑器。

## 为什么是重写而不是换核

原版 BlueGriffon 3.1 跑在 **Gecko 55.0a1（2017-04）** 上，编辑器能力是打进内核 C++ 源码的补丁。
实测把它的 160KB 补丁往 2025-07 的 mozilla-central 上移植：**96.4% 的 hunk 冲突、35/100 个目标文件在内核里已不存在**；
前端依赖的 XBL、XUL overlay 等机制在现代内核里已被删除，能装下旧架构的最后一代内核 ≈ Gecko 68（2019）。

结论：**换现代内核 = 重写外壳**。详见 [`../资料库/换核可行性报告.md`](../资料库/换核可行性报告.md)。

## 功能（v1.0）

**编辑**

> 编辑区始终满宽，像浏览器一样由网页自身 CSS 决定布局，不再有「纸张」边框。


- 所见即所得：标题/正文/引用/代码块、加粗/斜体/下划线/删除线、文字与背景色、有序/无序列表、对齐、清除格式
- 插入：链接、图片（自动内嵌为 data URL）、表格、水平线
- **表格右键菜单**：上方/下方插入行、左侧/右侧插入列、删除行/列、删除整个表格
- **AA 文本编辑模式**（工具栏「AA文本编辑模式」或 视图 → AA 文本编辑模式，Ctrl+Alt+M）：进入后**自动圈出整页所有 AA 右侧文字**，直接在页面上就地编辑；**↑/↓ 在圈选之间跳转**（忽略普通文字），一行多段文字分别识别；只有圈出的文字可选中/可编辑（字符画不可选），Ctrl+A 只选当前圈选文字、复制只取文字，**Esc 退出 AA 模式**；AA 模式工具栏会显示「字符差异上限」（0-999，默认 10，自动保存，下次打开仍沿用），用于控制库模板匹配的容差：越大越容易匹配、越小越严格；保存时自动去掉高亮标记
- **样式面板**（工具栏「样式」或 视图 → 样式面板）：
  - 属性页：类名、字体、字号、行高、字色、底色、宽度、对齐、外边距、内边距、边框、圆角、清除行内样式
  - CSS 页：直接编辑文档内 `<style>` 样式表，点「应用」立即生效
- **源代码视图**：CodeMirror 5，和所见即所得双向同步（F4）

**文件**

- 新建 / 打开 / 保存 / 另存为；打开本地文件自动识别编码（UTF-8 / Shift_JIS / EUC-JP / UTF-16 / GBK），保存时统一转为 UTF-8 并修正 `<meta charset>`
- **按网址打开网页**（工具栏「网址」或 文件 → 打开网址…，Ctrl+Shift+O）：抓取 http/https 页面并用现代内核渲染，可继续编辑/另存
- **最近打开**（文件菜单）
- **导出 EPUB**：生成标准 EPUB 3（mimetype / container.xml / content.opf / nav.xhtml / content.xhtml）
- **退出前确认**：有未保存修改时提示「保存并退出 / 不保存退出 / 取消」

**界面**

- 原生菜单 + 快捷键（Ctrl+N/O/S、Ctrl+B/I/U、Ctrl+Alt+S 样式面板、F4 源码、F12 开发者工具）
- 状态栏：编辑模式、字数、文件路径

## 运行

### 方式一：便携版（推荐）

双击 `发布\NeoGriffon\NeoGriffon.exe`；如果闪退，改双击同目录的 `启动NeoGriffon.bat`。
整个文件夹可以复制到任意位置或别的 64 位 Windows 电脑，无需安装。

### 方式二：开发模式

1. 双击 `安装依赖.bat`（已装过可跳过）
2. 双击 `启动.bat`

### 代理 / 网络说明

- 打开网址时会主动读取 Windows 注册表代理（ProxyEnable / ProxyServer）并用 Electron API **显式设置**，
  不依赖 Chromium 自动识别（本机实测自动识别不生效，只有 TUN 模式能走网络）
- 「打开网址」对话框里可以手动填代理（支持 127.0.0.1:10081、http://...、http=...;https=...）
- 抓取顺序：指定代理 → 系统代理 → 直连，任一成功即返回；失败时弹窗会列出每一步原因
- 每次打开网址的尝试都会记录到 .userdata/urlfetch.log（便携版在 esources/app/.userdata/），排障时可以直接看

### 环境兼容说明（本机实测）

这台 Windows 10 机器上，Electron 45 的 Chromium 沙箱初始化会被系统拒绝，表现为启动即崩、退出码 `-2147483645`
（对照实验：`electron --version` 崩、`electron --no-sandbox --version` 正常；同机 Edge 沙箱正常）。

因此所有启动入口都带 `--no-sandbox`，主进程启动时也会自动补这个开关（便携版双击 exe 同样生效）。

## AA 识别回归（改 AA 相关代码后必跑）

```bash
node tools/aa-verify.mjs
```

- 用 `test-fixtures/sample-yaruo27.html`（真实帖子页）跑同一份识别核心（`renderer/aa-core.js`，GUI 与测试共用）
- 输出 `test-output/aa-verify.txt`：关键句回归、识别样本、疑似漏识别、可能过圈
- 验收标准：关键句全部 OK、疑似漏识别只剩字符画碎片、可能过圈为 0

## 自检

- **GUI 自检**：双击 `自检.bat`，跑 23 项检查（编辑命令、序列化、源码视图、样式面板、样式表、EPUB 结构、截图），
  结果写 `test-output\selftest.json`，截图 `test-output\screenshot.png`
- **静态检查**：`node tools/static-check.mjs`，23 项（文件装配、依赖、命令映射、关键实现、主进程安全配置）

## 目录结构

```
NeoGriffon/
├─ main.js                 主进程：窗口、菜单、文件对话框、最近文件、EPUB、退出确认、IPC
├─ preload.js              安全桥（contextIsolation 下暴露有限 API）
├─ renderer/
│  ├─ index.html           界面骨架（工具栏 / 编辑区 / 源码区 / 样式面板 / 右键菜单）
│  ├─ styles.css           界面样式
│  └─ app.js               编辑器逻辑（所见即所得、样式面板、表格操作、EPUB 数据）
├─ test/selftest.js        自动化 GUI 自检
├─ tools/
│  ├─ static-check.mjs     静态检查（不需 Chromium）
│  ├─ fetch-electron.mjs   从国内镜像下载 Electron 运行时
│  ├─ install-deps.ps1     一键装依赖
│  └─ build-portable.ps1   打包便携版
├─ 安装依赖.bat / 启动.bat / 自检.bat / 构建便携版.bat
└─ 发布/NeoGriffon/        已构建好的便携版（约 360MB）
```

## 技术栈

- Electron 45（内置 Chromium 156）
- CodeMirror 5（源代码视图）
- JSZip（EPUB 打包，主进程内使用）
- 原生 HTML/CSS/JavaScript，**零构建步骤**

## 已知限制 / 后续

- 打开文档中的 `<script>` 不执行（iframe sandbox 禁止，属于安全设计）
- EPUB 目前是单文件整篇（未按标题拆章节、目录为单条）
- 未做：多标签编辑、拼写检查配置、深色主题、应用图标与签名安装包
- 图片以 data URL 内嵌，大图会让 HTML 变大（后续可改为相对路径资源管理）

- 批量语料检查：
ode tools/aa-corpus-audit.cjs <目录>，输出 	est-output/aa-corpus-audit.txt（逐文件统计 + 疑似漏识别/误圈样例）。

## AA 库

- 数据来源：「やる夫スレ用MLT収集所」v32.0（AAHub 分发的まとめZIP）：14984 个组、120.9 万条 AA、153 万条识别签名；完整库约 657MB，外置提供（含模板匹配索引）。AA 由日本 AA 社区匿名创作整理，无明确授权协议，仅供研究与个人使用。
- 工具栏「AA库」：按名称/分类搜索，预览后复制或插入到光标。
- 数据位置：便携版目录下 a-lib/（index.json + packs/*.json.gz + rt-sigs.bin）。
- AA 模式下会用库里的首行签名辅助判断字符画块（实测 2.6MB 页面仅增加约 11ms）。

## 许可与致谢

- 本程序为独立重写实现：界面与使用方式参考 BlueGriffon（Daniel Glazman 发起的开源 HTML 编辑器，Gecko 内核），**不包含 BlueGriffon 源码**，与原作者及 Disruptive Innovations 无隶属或背书关系。
- 本项目代码以 **MPL-2.0** 许可发布（见 package.json）。
- 第三方组件：Electron（MIT）、CodeMirror 5（MIT）、JSZip（MIT）。
- 字体使用系统自带的 MS PGothic / MS Gothic 等，不随程序分发。