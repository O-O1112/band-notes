# 腕上便签（`band-notes`）

> 适配小米手环 9 / 10 / 11 跑道屏、Band 8 Pro / 9 Pro / 10 Pro、REDMI Watch 4 / 5 / 6 与 Xiaomi Watch S3 / S4 / S5 的纯离线高对比极简笔记应用（`io.github.o_o1112.bandnotes`）。

## 核心特性
- **100% 纯离线独立运行**：免注册、免 API Key、无需常驻代理，装上即开即用。
- **双轨输入法架构**：
  - `band-pill`（212×520 跑道屏）：专用 **3×3 九宫格拼音 / 英文 / 符号 / 数字键盘**（`t9Engine.js` 匹配 6,763 汉字词库，零横向裁切）。
  - `band-pro` / `watch-square` / `watch-round`：沿用成熟 **横滑 QWERTY 全键盘**，内置笔记与待办高频快捷短语。
- **干净启动**：首次打开无预置罐头便签，空白首页即见品牌标识与 `+ 新建便签` 主操作入口。
- **笔记与可交互待办**：支持随记 / 待办 / 取件 / 置顶分类（卡片左侧彩色脊线与柔和分类角标区分）；以 `- [ ] ` 开头的待办行在详情页可直接点击圆角复选框切换完成状态。
- **护眼三主题与大号清晰字体**：极简黑、护眼暖纸（`#f3e7ce`）、晨光白三套高对比主题与 **22 / 26 / 30px**（默认 `26px`）三档阅读字号，全部采用静态 `class` 与内联配色防止小米 Vela 界面坍缩。
- **可选配套插件 `Band-Notes-1.0.0.abp`**：不装插件亦可完整单机使用；若在 AstroBox 选装同名同步助手，可从电脑/手机输入框、剪贴板或 `.txt`/`.md` 文件一键将长文推送到手环，并支持拉取手环便签导出为 Markdown。

## 目录结构
- `src/`：默认 `band-pro`（336px）与共享存储、主题、同步协议、横滑全键盘模块
- `variants/band-pill/`：跑道屏（212px）专属九宫格 T9 键盘与窄屏界面
- `variants/watch-square/`、`variants/watch-round/`：方表（432px）与圆表（466px）适配
- `astrobox-plugin/`：可选 Rust/WASI 同步助手源码与 `.abp` 打包脚本
- `tests/`：Node 单元测试（T9 引擎、便签存储、同步协议、静态类名安全检查）
- `docs/implementation_plan/`：架构与实作计划归档

## 测试与构建
```powershell
npm test
npm run build:all
# 可选构建 AstroBox 插件 (.abp)
powershell -ExecutionPolicy Bypass -File .\astrobox-plugin\build.ps1
```
