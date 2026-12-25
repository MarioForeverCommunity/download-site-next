# 生产发布

生产站采用“完整 release + 原子切换”：

```text
/data/mfdownload/                             站点统一根目录
├── mfdownload-next/                           网站源码仓库
├── mfdownload-data/                           独立数据仓库
├── releases/<site12>-<data12>/               不可变候选发布
├── current -> releases/<site12>-<data12>     在线版本
├── tmp/                                      暂存构建
└── state/                                    失败发布冷却时间戳

/data/wwwroot/download.marioforever.net
└── -> ../mfdownload/releases/<site12>-<data12> 稳定 Nginx 网站入口（单层链接）
```

每个 release 同时包含 Vite 站点产物、`data/`、`api/`、`server/api.js` 和 `manifest.json`。Bun API 进程读取 `current/api`；站点文件、原始数据、图片和静态 API 均来自同一份快照，避免跨版本混用。

## 自动发布流程

`production-deploy.sh` 可安装为 `/root/deploy_mfdownload.sh`，由现有 crontab 每 3 分钟调用：

```cron
*/3 * * * * /root/deploy_mfdownload.sh >> /root/deploy_mfdownload.log 2>&1
```

脚本行为：

1. 使用 `/run/lock/mfdownload-deploy.lock` 防止重叠运行。
2. 分别以 `--quiet` 获取网站仓与数据仓 `origin/main` 的精确 SHA。
3. 与当前 `manifest.json` 比较；相同则静默退出，不向日志追加内容。失败版本进入 15 分钟冷却，避免每 3 分钟重复切换故障版本。
4. 在固定工具目录 `tooling/site` 检出对应网站 SHA；只有 `package.json` 或 `bun.lock` 的内容指纹变化时才执行 `bun install`，普通站点修改与纯数据发布都复用已有依赖。数据通过 `git archive` 从精确数据 SHA 导出，不读取工作树中的未提交文件。
5. 网站 SHA 变化时由 Vite 完整构建前端，并重新打包 Bun API；只有数据 SHA 变化时传入 `MFD_REUSE_SITE_FROM=<当前 release>`，只复制上一 release 的前端静态文件与 `server/api.js`，重新生成数据、图片索引、静态 API 与 manifest，不执行 Vite 构建和服务端打包。
6. 验证所需文件、manifest SHA、打包后的 Bun API、静态 API 与页面健康状态。
7. 将 release 原子移入 `releases/`，预先生成两个临时链接后，分别以 `mv -Tf` 替换 `current` 和 `/data/wwwroot/download.marioforever.net`。两个链接都直接指向同一个真实 release 目录，webroot 不经过 `current` 形成二级链接。
8. 失败时恢复原 `current`；成功时只保留最近 3 份 release，当前版本永不清理。

仅数据变化时复用前端构建结果，因此页面的“构建于”保持上一次前端构建时间，“数据更新于”则取自新 manifest 的 `dataPublishedAt`。

## 首次切换

首次切换应先保留旧 webroot，不直接覆盖在线目录：

1. 备份原 crontab、`/root/deploy_mfdownload.sh`、Nginx 配置和 `mfdownload-api.service`。
2. 暂停本项目的 3 分钟 cron，仅暂停该行，不影响服务器上的其他项目。
3. 将网站仓库和公开数据仓库分别放在 `/data/mfdownload/mfdownload-next` 与 `/data/mfdownload/mfdownload-data`，确保二者使用预期的 `main` 提交。
4. 创建部署根目录及 `releases/`、`tmp/`、`state/`；先将旧 webroot 归档为 `legacy-webroot-<siteSha>`，再创建 `/data/wwwroot/download.marioforever.net -> /data/mfdownload/current`。初始化时让 `current` 指向 legacy release，确认内容不变后再切换新 release。
5. Nginx 的 `root` 保持为 `/data/wwwroot/download.marioforever.net`。切换网站入口前执行 `nginx -t` 并 reload，确认旧站内容仍可访问。
6. 安装新的 `mfdownload-api.service`，使 `WorkingDirectory`、`ExecStart` 和 `MFD_API_DIR` 指向部署根目录的 `current`；执行 `systemctl daemon-reload`，此时不要重启，旧服务继续运行。
7. 先在 `tmp/` 中构建并验证候选 release；确认页面、图片、静态 API 与 `/api/v2/` 一致后再运行发布脚本。发布脚本会切换 `current`、重启新 unit 并执行健康检查。
8. 安装 `/root/deploy_mfdownload.sh`、logrotate 配置并恢复每 3 分钟任务。
9. 至少观察一个完整运行周期，再决定何时清理 legacy webroot 归档。

`/data/wwwroot/download.marioforever.net` 与 `/data/mfdownload/current` 都直接指向同一个真实 release。发布时脚本会同时更新两个链接，因此 Nginx 配置无需修改，WinSCP 也能把 webroot 作为单层链接目录直接打开。回滚时脚本同样会把两个链接切回上一份完整 release 并重启 API。

`/etc/logrotate.d/mfdownload-deploy` 每周轮转一次，保留最近 5 份日志；`maxsize 10M` 仍作为单份日志提前轮转上限。

## 回滚

- 数据错误：用上一数据 SHA 重新发布，或直接把 `current` 切回上一 release。
- 站点代码错误：切回上一 release 后重启 `mfdownload-api.service`。
- 调度或仓库故障：保留当前 `current`，不会清空在线目录。
- 冷却中的失败版本：修复后删除对应的 `state/failed-<site12>-<data12>.timestamp`，即可在下一轮立即重试。
- Git 回退不能替代生产回滚；先在部署层恢复服务，再决定是否 revert 网站提交。

## Cloudflare Pages

`next` 的 Cloudflare Pages 自动部署计划下线。`next` 仍作为网站代码开发分支；需要可视化预览时使用本地 `bun run dev`、`bun run preview`，或服务器上的受控影子目录。不要在数据从网站仓库移除后继续让 Pages 使用旧构建方式。
