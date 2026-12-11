# 部署说明（阿里云 ECS + 宝塔）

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

域名解析由站点负责人另行配置。本仓库不写 `CNAME`，也不绑定 GitHub Pages
自定义域名。

## 一、宝塔新增站点

网站 → 添加站点：

| 项目 | 填什么 |
| --- | --- |
| 域名 | 等 DNS 配好后再填正式域名和 `www` |
| 根目录 | `/verifly/verifly-portal/public` |
| PHP 版本 | 纯静态 |
| 数据库 / FTP | 都不建 |

如果和 activity-66-portal 在同一台 ECS 上，可以直接复用现有的 `deploy` 用户、
SSH key 和 GitHub Secrets，只需要新建站点目录并单独配置域名。

## 二、服务器上建部署用户

如果服务器上还没有 `deploy` 用户：

```bash
useradd --create-home --shell /bin/bash deploy
install -d -m 755 -o deploy -g deploy /verifly/verifly-portal/public
```

已经有 `deploy` 用户时，只执行 `install` 这一行。

## 三、本地生成密钥

已有 activity-66 部署密钥时可直接复用，不需要重新生成：

```bash
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/verifly_deploy -N ""
ssh-copy-id -i ~/.ssh/verifly_deploy.pub deploy@ECS_IP
```

## 四、GitHub 配置

Settings → Secrets and variables → Actions，三个 secret：

| 名称 | 值 |
| --- | --- |
| `ALIYUN_HOST` | ECS 公网 IP |
| `ALIYUN_USER` | SSH 用户，一般是 `deploy` |
| `ALIYUN_SSH_KEY` | 部署私钥全文 |

端口默认 22，不是 22 时再加 `ALIYUN_PORT`。

DNS 配好、站点可以通过公网访问后，再添加一个 variable：

| 名称 | 值 |
| --- | --- |
| `ALIYUN_PUBLIC_URL` | 例如 `https://www.example.com` |

未配置时 workflow 只跳过发布后线上检查并给出 warning，不影响文件发布。

## 五、跑第一次发布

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

## 六、宝塔里开 HTTPS

DNS 指向 ECS 后，站点设置 → SSL → Let's Encrypt → 申请 → 开启强制 HTTPS。

## 七、验证

配置 `ALIYUN_PUBLIC_URL` 后，workflow 会检查首页、HTML/CSS/字体资源和
`REVISION`，并与当前 `GITHUB_SHA` 比对。

手动检查：

```bash
curl -sI https://正式域名/
curl -s  https://正式域名/REVISION
```

## 八、回滚

发布就是 push `main`。

回滚在 GitHub Actions 里做：找到上一次成功的
`Deploy portal to Aliyun ECS`，点 Re-run all jobs，它会用那次的 commit
重新构建并覆盖服务器文件。

服务器不保留历史版本，目录是直接覆盖，不是原子切换。`--delay-updates`
只缩短新旧文件并存的窗口。

## 注意

- 服务器需要安装 `rsync`。
- `.well-known` 和 `.user.ini` 不参与删除，避免破坏宝塔的证书验证文件和配置。
- 正式域名切到 ECS 后，在 GitHub 仓库 Settings → Pages 关闭旧 Pages 站点，
  避免旧预览继续更新。
