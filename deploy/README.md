# Docker Compose 部署与回滚

前端发布包包含 Vite 构建文件、容器配置、同步脚本和锁定的日历解析库。SSH 私钥和个人 GitHub 令牌不进入发布包、镜像或容器。主机凭据只用于登录，不要把整个工作目录复制上去。

## 打包

用项目版本的 pnpm 安装依赖。运行下列命令，使用新的版本目录名。

```sh
pnpm test
pnpm build
node deploy/package.mjs RELEASE_ID
tar -czf RELEASE_ID.tar.gz -C .cache/releases/RELEASE_ID compose.yaml package.json deploy dist scripts src node_modules
```

将压缩包传到服务器独立的应用目录，核对 SHA-256 后解压到空的 `releases/RELEASE_ID`。发行包内的分享图片地址指向主站域名。自行部署时同时修改 [打包脚本](package.mjs)、[宿主机站点配置](liusui.caddyfile) 和 [同步源](mirror.ts)。

## 启动与更新

主站根目录是 `/opt/liusui`，其中 `current` 指向当前版本。首次启动前创建数据目录，按需设置镜像源。已有部署继续使用已有的配置和数据目录。

```sh
cd /opt/liusui
install -d -m 0750 -o 65532 -g 65532 state
printf '%s\n' 'LIUSUI_STATE=/opt/liusui/state' > compose.env
```

`compose.env` 可以通过 `CADDY_IMAGE` 和 `NODE_IMAGE` 指定本地已有的可信镜像，分别使用 Caddy 2 和 Node 24.12+。主站使用已缓存的镜像。配置文件不需要任何服务令牌。

在指定版本下运行下面的命令。Compose 项目名保持为 `liusui`，这样只会更新该站点。确认容器健康后更新 `current` 链接。

```sh
cd /opt/liusui/releases/RELEASE_ID
docker compose -p liusui --env-file /opt/liusui/compose.env config --quiet
docker compose -p liusui --env-file /opt/liusui/compose.env up -d --wait --wait-timeout 90
curl -fsS http://127.0.0.1:18638/data.json | python3 -c 'import json,sys; s=json.load(sys.stdin); print(s["checkedAt"],len(s["events"]))'
ln -sfn /opt/liusui/releases/RELEASE_ID /opt/liusui/current
```

宿主机 Caddy 在配置中导入站点目录，首次上线时将 [liusui.caddyfile](liusui.caddyfile) 放入该目录。运行 `caddy validate --config /etc/caddy/Caddyfile`，确认通过后运行 `systemctl reload caddy`。日常更新无需重启主机 Caddy。

## 验收

```sh
cd /opt/liusui/current
docker compose -p liusui --env-file /opt/liusui/compose.env ps
docker compose -p liusui --env-file /opt/liusui/compose.env logs --tail 20 sync
curl -fsSI https://liusui.ztcaoll222.cn/
```

在开发机设置 `TEST_URL` 为主站或 Pages 备用站地址，运行 `pnpm test:e2e` 可对照两个入口验证交互。更新页面代码要重新打包发布。数据更新无需重建镜像或 SSH 登录。

## 回滚

在上一个已知正常的发行目录执行同一组 Compose 启动和验收命令，再将 `current` 改指该版本。保留 `state` 里的已校验快照。每次切换版本前先确认目录存在，不要使用会移除数据卷的命令。
