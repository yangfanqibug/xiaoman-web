# 小满

> 今天的事，刚刚好装得下。

一个把「打开电脑后要先干的一堆事」收在一屏里的桌面板：今天要做什么、这一周怎么排、习惯有没有断、课在哪间教室、常用应用和文件在哪、番茄钟几点开始。

同一套前端代码出两个形态：**Windows 桌面端**和**网页版**。后端用 Supabase（账号 + 云同步），两端登录同一账号，数据互通。

- 网页版：<https://yangfanqibug.github.io/xiaoman-web/>
- 桌面端：`小满-win32-x64/小满.exe`（免安装，解压即用）
- 演示账号：`xiaoman.demo@163.com` / `xiaoman123`（登录页有「一键填入」）

## 八个模块

| 模块 | 做了什么 |
| --- | --- |
| 工作台 | 天气、时钟、今日待办、便签、本周、打卡、倒数日、常用应用、最近文件，九张卡片一屏 |
| 日程 | 月历 42 格 + 逾期/待处理/未安排分组，点日期加待办 |
| 打卡 | 习惯列表、+1/-1、进度条、今日完成率 |
| 课程表 | 7 天 × 8 节，点格子增删改，老师/教室一起记 |
| 应用 | 扫描桌面快捷方式和开始菜单，按办公/设计/开发等分类，点开就启动 |
| 文件 | 桌面、下载、文档、图片、视频和各盘符，按类型筛，双击用系统程序打开 |
| 网页 | 常用站点分类收纳，点开用默认浏览器打开 |
| 番茄钟 | 25/5/15 三种节奏、圆环倒计时、轮次统计、雨声白噪音 |

## 为什么要有桌面端

浏览器拿不到文件系统，也启动不了本地程序。「应用」「文件」这两页在网页版里会显示一张说明卡，桌面版才能真的扫盘、列目录、`shell.openPath`。

## 技术结构

```
前端   Electron 主进程 + 原生 JS 渲染层（无框架）
       主进程：扫应用/列目录/开文件/窗口控制，走 IPC 暴露给渲染层（preload + contextBridge）
       渲染层：8 个视图 + 本地 store（localStorage 兜底，不登录也能用）
后端   Supabase
       Auth：邮箱密码注册登录，会话持久化
       Postgres：public.records(id, user_id, key, payload jsonb, updated_at)
       同步：登录后 7 份数据按 key upsert；改动后 900ms 防抖推送；换设备登录即拉回
       安全：RLS 策略 records_owner_all，仅 auth.uid() = user_id 可读写
```

## 本地跑

```bash
cd 桌面管家
npm install
npm start
```

网页版直接起个静态服务即可（`index.html` 无构建步骤）：

```bash
cd 小满-web
python -m http.server 8080
```

## 打包

```bash
npx electron-packager . 小满 --platform=win32 --arch=x64 --out=dist --ignore="node_modules"
```
