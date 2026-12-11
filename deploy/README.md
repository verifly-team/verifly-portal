# 部署说明（阿里云 ECS + 宝塔）

当前生产地址：

- `https://verifly-ai.com`
- `https://www.verifly-ai.com`

ECS：`47.238.73.174`（阿里云香港）

纯静态站，部署方式与 activity-66-portal 一致：

```text
push main → GitHub Actions 构建 dist → SSH/rsync 到 ECS → 发布后检查
```

项目目录与网站根目录：

```text
/verifly/verifly-portal
└── public
```

CI 只写入 `/verifly/verifly-portal/public`，宝塔站点根目录也指向这个目录。
其他项目目录都保持在根目录的 `/verifly` 下，不写到系统其他位置。

## 一、DNS

域名在阿里云云解析，权威 DNS 为 `dns25.hichina.com`、`dns26.hichina.com`。
生产记录：

| 主机记录 | 类型 | 记录值 | TTL |
| --- | --- | --- | --- |
| `@` | A | `47.238.73.174` | 600 |
| `www` | A | `47.238.73.174` | 600 |

不需要单独配置 AAAA 或 CAA。两条 A 记录必须同时指向 ECS；否则 Let's Encrypt
按不同网络出口验证时可能失败。

## 二、宝塔站点

当前站点已经创建：

| 项目 | 填什么 |
| --- | --- |
| 站点名 | `verifly-ai.com` |
| 域名 | `verifly-ai.com`、`www.verifly-ai.com` |
| 根目录 | `/verifly/verifly-portal/public` |
| PHP 版本 | 纯静态 |
| 数据库 / FTP | 都不建 |

宝塔里 HTML 静态站的 Nginx 配置文件名是
`/www/server/panel/vhost/nginx/html_verifly-ai.com.conf`。日常站点设置应继续在
宝塔面板里改，不要直接改这个文件。

网站文件必须保持 `deploy:deploy`，目录 `755`、文件 `644`。宝塔修改站点根目录
后可能把目录内文件改回 `www:www`；如果 GitHub Actions 发布时报权限错误，用
root 恢复一次：

```bash
chown -R deploy:deploy /verifly/verifly-portal/public
find /verifly/verifly-portal/public -type d -exec chmod 755 {} +
find /verifly/verifly-portal/public -type f -exec chmod 644 {} +
```

## 三、服务器部署用户

如果服务器上还没有 `deploy` 用户：

```bash
useradd --create-home --shell /bin/bash deploy
install -d -m 755 -o deploy -g deploy /verifly/verifly-portal/public
```

已经有 `deploy` 用户时，只执行 `install` 这一行。

## 四、SSH 密钥

已有 activity-66 部署密钥时可直接复用，不需要重新生成：

```bash
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/verifly_deploy -N ""
ssh-copy-id -i ~/.ssh/verifly_deploy.pub deploy@ECS_IP
```

当前专用密钥是 `~/.ssh/verifly_portal_deploy_ed25519`，部署用户是
`deploy@47.238.73.174`。

## 五、GitHub 配置

Settings → Secrets and variables → Actions，三个 secret：

| 名称 | 值 |
| --- | --- |
| `ALIYUN_HOST` | `47.238.73.174` |
| `ALIYUN_USER` | `deploy` |
| `ALIYUN_SSH_KEY` | 部署私钥全文 |

端口默认 22，不是 22 时再加 `ALIYUN_PORT`。

发布后线上检查使用一个 variable，当前已设置：

| 名称 | 值 |
| --- | --- |
| `ALIYUN_PUBLIC_URL` | `https://verifly-ai.com` |

未配置时 workflow 只跳过发布后线上检查并给出 warning，不影响文件发布。

## 六、发布

push `main` 会自动运行 `Deploy portal to Aliyun ECS`，也可以在 Actions 里手动
Run workflow。

流程会：

1. 执行 `tests/site-smoke.sh`；
2. 把站点文件复制到干净的 `dist/`；
3. 写入当前 commit 到 `dist/REVISION`；
4. 本地启动静态服务器，检查 HTML、CSS、JS、图片和字体；
5. rsync 覆盖服务器站点目录。

本地可以复现同一套检查：

```bash
sh tests/site-smoke.sh
sh scripts/build-dist.sh
node scripts/verify-dist.mjs
```

## 七、HTTPS 与续期

站点使用 Let's Encrypt 证书，覆盖：

```text
verifly-ai.com
www.verifly-ai.com
```

当前证书有效期到 `2027-03-11`，宝塔已开启强制 HTTPS。HTTP 会 301 到 HTTPS。

宝塔的每日续签任务在 22:41 运行：

```text
/www/server/panel/pyenv/bin/python3 -u /www/server/panel/class/acme_v2.py --renew_v2=1
```

证书私钥权限保持 `600`，证书目录保持 `700`。续签日志在
`/www/server/cron/3ab48c27ec99cb9787749c362afae517.log`。

## 八、验证

配置 `ALIYUN_PUBLIC_URL` 后，workflow 会检查首页、HTML/CSS/字体资源和
`REVISION`，并与当前 `GITHUB_SHA` 比对。

手动检查：

```bash
curl -sI https://verifly-ai.com/
curl -s  https://verifly-ai.com/REVISION
curl -sI https://www.verifly-ai.com/
```

证书检查：

```bash
echo | openssl s_client -connect verifly-ai.com:443 -servername verifly-ai.com \
  2>/dev/null | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

## 九、回滚

发布就是 push `main`。

回滚在 GitHub Actions 里做：找到上一次成功的
`Deploy portal to Aliyun ECS`，点 Re-run all jobs，它会用那次的 commit
重新构建并覆盖服务器文件。

服务器不保留历史版本，目录是直接覆盖，不是原子切换。`--delay-updates`
只缩短新旧文件并存的窗口。

## 注意

- 服务器需要安装 `rsync`。
- `.well-known` 和 `.user.ini` 不参与删除，避免破坏宝塔的证书验证文件和配置。
- 页面联系按钮当前使用 `mailto:hello@verifly-ai.com`。该域名目前没有 MX
  记录，正式接收邮件前需要开通企业邮箱或配置邮件转发。
- 正式域名切到 ECS 后，在 GitHub 仓库 Settings → Pages 关闭旧 Pages 站点，
  避免旧预览继续更新。
