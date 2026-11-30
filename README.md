# dsh-plugin-daily-panel

侧栏「插件日推」面板：集中展示每天推送的插件条目，有新推送时侧栏图标出现小红点。

A sidebar panel for DeepSeek Harness that shows the daily plugin push entries; the sidebar icon lights up a red dot when new pushes arrive.

## 安装 Install

```bash
dsh plugin add dsh-plugin-daily-panel
```

或从 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 插件市场安装。

## 用法 Usage

- 侧栏点开「插件日推」图标，查看当天推送条目（分类、星级、要点、风险提示）。
- Agent 通过内置的 `plugin_daily_publish` 工具写入当天条目，格式由工具保证，不会写歪。
- 数据存放在 profile 目录下的 `plugin-daily-inbox.json`，面板轮询只读路由刷新。

## 功能 Features

- 每日条目卡片：钩子行、分类标签、星级、4–6 条要点、风险/前置条件
- 新推送红点提醒，读过自动清除
- 历史条目保留最近 60 条
- 中英双语界面（locale/en.json、locale/zh.json）

## License

MIT © 2026 Refreshing-CZQ
