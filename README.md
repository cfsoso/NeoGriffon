# NeoGriffon（当前版本：1.31）

用现代 Chromium 内核重写的 BlueGriffon 式所见即所得 HTML 编辑器，主要面向日文 AA 串（如 FGO 安科帖）的翻译、校对与排版。

仓库：<https://github.com/cfsoso/NeoGriffon>

## 为什么是重写而不是换核

原版 BlueGriffon 3.1 跑在 **Gecko 55.0a1（2017-04）** 上，编辑器能力是打进内核 C++ 源码的补丁。实测把它的 160KB 补丁往 2025-07 的 mozilla-central 上移植：**96.4% 的 hunk 冲突、35/100 个目标文件在内核里已不存在**；前端依赖的 XBL、XUL overlay 等机制在现代内核中已被删除，能装下旧架构的最后一代内核约为 Gecko 68（2019）。

结论：**换现代内核 = 重写外壳**。

## 功能（v1.31）

### 编辑

- 所见即所得：标题/正文/引用/代码块、段落样式、加粗/斜体/下划线/删除线、文字与背景色、列表、对齐、类名、清除格式
- 插入：链接、图片（自动内嵌为 data URL）、表格、水平线
- 表格右键菜单：上方/下方插入行、左侧/右侧插入列、删除行/列、删除整个表格
- **查找 / 替换**（Ctrl+F）：支持跨 `span.ng-term` 等行内标记匹配；「替换 / 全部替换」按 DOM 范围替换
- **撤销 / 重做**（Ctrl+Z / Ctrl+Y）：快照式历史，记录所有编辑（包括文字样式、注音、术语替换、表格等程序化操作），最多保留 20 步或约 24M 字符
- **源代码视图**（F4）：CodeMirror 5 与所见即所得双向同步；切换时保持光标位置对应

### 样式面板（工具栏「样式」或 视图 → 样式面板）

- **段落与文字**页：段落样式、列表、对齐、类名、字体、字号、行高、字色、底色、加粗/斜体/下划线/删除线、清除行内样式
  - 「载入格式」读取光标/选区处的实际计算样式到面板
  - 「应用文字样式」把当前文字样式应用到选区；**只作用于选中文字，或选区真正跨多个块时才作用于这些最内层块**，不会改外层容器或整段
  - 字体下拉框选择即应用，旁边的「应用」按钮也只应用 `font-family`；「继承父元素」为不指定字体的选项
  - 字色、底色的「应用」只应用对应的 `color` / `background-color`
- **盒模型**页：宽度、外边距、内边距修改即生效；边框粗细/线型/颜色/圆角由「应用边框/圆角」统一应用，作用于光标所在段落，留空清除
- **CSS**页：直接编辑文档内 `<style>` 样式表，点「应用样式表」立即生效并随文档保存

### 原文对照 / 术语库 / 校对

- **原文对照**（工具栏「原文对照」）打开可拖动的浮动窗口：
  - 两列列表（原文 / 译文），自动校对：未翻译假名、括号/引号不配对，问题行标红，可「只看问题」
  - 点译文单元格就地编辑，输入实时写回文档；Enter / Esc / 失焦结束
  - 点列表行跳到文档对应位置并居中；可勾选/全选/清除/复制；「应用文字样式」把左侧栏当前文字样式应用到勾选行对应的编辑器文本
  - 首次打开会在同目录生成 `<文件名>.aa-record.json` 记录块结构，之后按记录定位，不受译文修改影响；记录与文档结构不符时会提示刷新
- **术语库**（工具栏「术语库」）：
  - 每行一条 `日文=中文`，按库保存为独立 JSON 文件（`<app>\.userdata\term-libs\<库名>.json`），支持新建/重命名/删除/切换库
  - 「一键替换」扫描全文（跳过编辑器自身界面元素和已有术语标记），按最长匹配替换为 `<span class="ng-term" data-term="原日文">译文</span>`；页面显示不变
  - 「还原特定术语」按当前显示文本还原匹配的标记；「还原所有术语」解开全部标记
  - 术语库非空时自动用 CSS Highlight API 高亮全文命中位置（不修改 HTML）
  - 术语状态（条数/命中数）显示在术语页内

### AA 相关

- **AA库**：按名称/分类搜索，预览后复制或插入到光标；AA 数据为外置大库（见下），不随仓库分发
- **AA替换**（工具栏「AA替换」）：按 AA 库匹配整段字符画，替换为文本或图片，带预览、前后导航和容差设置
- **分割截图**（工具栏「分割截图」）：拖横向红线定上下分段、拖左右竖线定宽度，按段导出同宽 PNG；右键红线可删除该线
- **标准化**（工具栏「标准化」）、视图 → 强制日文字体 / 行距设置：给 AA 页面统一日文字体与 18px 行距

### 文件 / 界面

- 新建 / 打开 / 保存 / 另存为；本地文件自动识别编码（UTF-8 / Shift_JIS / EUC-JP / UTF-16 / GBK），保存统一转 UTF-8 并修正 `<meta charset>`
- 打开本地文件时在页面解析前注入 `<base href="文件目录/">`，页面相对路径的 CSS、图片可以正常加载
- **按网址打开网页**（工具栏「网址」或 文件 → 打开网址…，Ctrl+Shift+O）：抓取 http/https 页面后编辑/另存；支持系统代理/手动代理/直连
- **最近打开**；**导出 EPUB**（EPUB 3：mimetype / container.xml / content.opf / nav.xhtml / content.xhtml）；**退出前确认**未保存修改
- 文件关联：构建出的便携版目录里带 `注册文件关联.bat` / `取消文件关联.bat`（Windows 注册 `Open with`，首次可能仍需在系统里选一次默认程序）；单实例运行，再次用关联打开会切到已有窗口
- 界面：原生菜单 + 快捷键（Ctrl+N/O/S、Ctrl+B/I/U、Ctrl+Alt+S 样式面板、F4 源码、F12 开发者工具）；状态栏显示模式、字数、文件路径

## 获取与构建

```bash
git clone https://github.com/cfsoso/NeoGriffon.git
cd NeoGriffon
```

### 开发模式

1. 双击 `安装依赖.bat`（或执行 `npm install`；已装过可跳过）
2. 双击 `启动.bat`（或执行 `npm start`）

依赖：Electron 45.2.3、CodeMirror 5.65.16、JSZip 3.10（`node_modules/` 不入库）。

### 构建便携版

双击 `构建便携版.bat`，或：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-portable.ps1
```

输出 `发布\NeoGriffon\`（约 312MB，整个文件夹可复制到任意位置或其他 64 位 Windows 电脑，无需安装）。

> 仓库的 `.gitignore` 排除了 `发布/`、`node_modules/`、`.userdata/`、测试输出和语料，别人拿到仓库后需要自己 `安装依赖.bat` + 构建一次。更新已有便携版时，**先备份便携版 `resources\app\.userdata\`**（术语库、自动保存、日志等都在这里；重新构建会清空整个输出目录）。

### 环境兼容说明

部分 Windows 机器上 Electron / Chromium 沙箱初始化会被系统拒绝（启动即崩、退出码 `-2147483645`）。所有启动入口和主进程都会自动加 `--no-sandbox`，便携版双击 exe 同样生效。

### 代理 / 网络说明

- 「打开网址」优先用对话框里手动填写的代理（支持 `127.0.0.1:10081`、`http://...`、`http=...;https=...`），再试 Windows 系统代理，最后直连
- 每次打开网址的尝试记录在 `.userdata/urlfetch.log`（便携版在 `resources/app/.userdata/`）

## 自检 / 回归

```bash
node tools/static-check.mjs      # 静态检查（当前 36 项：文件装配、依赖、命令映射、关键实现、主进程配置）
node tools/aa-verify.mjs         # AA 识别回归，用 test-fixtures/ 中的样例跑 aa-core.js
```

- **GUI 自检**：双击 `自检.bat`，自动检查编辑命令、序列化、源码视图、样式面板、样式表、EPUB 结构、截图等；结果写 `test-output\selftest.json`，截图 `test-output\screenshot.png`
- AA 识别回归输出 `test-output\aa-verify.txt`（关键句、识别样本、疑似漏识别、可能过圈）；验收标准：关键句全部 OK、疑似漏识别只剩字符画碎片、可能过圈为 0
- 批量语料检查：`node tools/aa-corpus-audit.cjs <目录>`，输出 `test-output/aa-corpus-audit.txt`

`test-output/`、`testenv/` 不提交；`test-fixtures/` 只保留 3 个 AA 回归样例，批量语料目录 `test-fixtures/corpus/` 不入库。

## 目录结构

```
NeoGriffon/
├─ main.js                 主进程：窗口、菜单、文件对话框、最近文件、EPUB、文件关联/单实例、IPC
├─ preload.js              安全桥（contextIsolation 下暴露有限 API）
├─ renderer/
│  ├─ index.html           界面骨架（工具栏 / 编辑区 / 源码区 / 样式面板 / 原文对照与术语库 / 右键菜单）
│  ├─ styles.css           界面样式
│  ├─ app.js               编辑器逻辑（编辑、样式面板、原文对照、术语、AA、表格、EPUB 数据）
│  ├─ aa-core.js           AA 识别核心（GUI 与回归测试共用）
│  └─ encoding.js          编码识别 / 解码
├─ test/selftest.js        自动化 GUI 自检
├─ test-fixtures/          3 个 AA 回归样例
├─ tools/
│  ├─ static-check.mjs     静态检查（不需 Chromium）
│  ├─ aa-verify.mjs        AA 识别回归
│  ├─ fetch-electron.mjs   从国内镜像下载 Electron 运行时
│  ├─ install-deps.ps1     一键装依赖
│  └─ build-portable.ps1   打包便携版（含文件关联 bat、使用说明）
├─ 安装依赖.bat / 启动.bat / 自检.bat / 构建便携版.bat
├─ package.json / package-lock.json
└─ .gitignore              （发布/、node_modules/、.userdata/、测试产物、语料不入库）
```

## 技术栈

- Electron 45.2.3（内置 Chromium 156）
- CodeMirror 5.65.16（源代码视图）
- JSZip 3.10（EPUB 打包，主进程内使用）
- 原生 HTML/CSS/JavaScript，**无前端构建步骤**

## 已知限制

- 编辑区 iframe 禁用页面脚本（sandbox 仅 `allow-same-origin allow-forms`）：安全，但页面依赖 JS 的自动布局/交互（例如某些站点的 AA 自动缩放脚本）不会生效，可能看到原页面没有的滚动条；编辑器不会替特定站点做适配
- 术语替换使用 HTML 内的 `<span class="ng-term" data-term="原日文">译文</span>` 标记。用浏览器 `designMode` 等外部方式编辑并转存时，浏览器会重排/合并节点，可能把标记撑大包住额外内容；建议只用 NeoGriffon 编辑，或在交给别人前先还原术语。打开文档时会自动清理空/异常的术语标记，但被撑大的 span 里若已吞掉正文，清理时只会解开结构、不会恢复被误并进去的内容
- 样式层 `span.ng-style-span` 会按文本节点分别包裹；在术语标记边界处应用样式不会破坏标记，但可能产生嵌套 span
- EPUB 目前为单文件整篇（未按标题拆章节、目录为单条）
- 未做：多标签编辑、拼写检查配置、深色主题、应用图标与签名安装包
- 图片以 data URL 内嵌，大图会让 HTML 变大
- 术语库、自动保存、调试日志位于应用目录 `.userdata/` 内；替换/重新构建便携版前请先备份

## AA 库

- 数据来源：「やる夫スレ用MLT収集所」v32.0（AAHub 分发的まとめZIP）：14984 个组、约 120.9 万条 AA、153 万条识别签名；完整库约 657MB，**外置提供，不随仓库分发**
- 数据位置默认在应用 userData 下的 `aa-lib/`（`index.json` + `packs/*.json.gz` + `art-sigs.bin`），可在 AA库界面切换目录；便携版对应 `resources/app/.userdata/aa-lib/`
- AA 由日本 AA 社区匿名创作整理，无明确授权协议，仅供研究与个人使用

## 许可与致谢

- 本程序为独立重写实现：界面与使用方式参考 BlueGriffon（Daniel Glazman 发起的开源 HTML 编辑器，Gecko 内核），**不包含 BlueGriffon 源码**，与原作者及 Disruptive Innovations 无隶属或背书关系
- 本项目代码以 **MPL-2.0** 许可发布（见 `package.json`）
- 第三方组件：Electron（MIT）、CodeMirror 5（MIT）、JSZip（MIT）
- 字体使用系统自带的 MS PGothic / MS Gothic 等，不随程序分发
