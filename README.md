# 全球气候演变 · AI气候预测三维平台

这是一个基于 React + Vite + Three.js 的高中地理交互网页，可用于展示全球气候演变、气温变化、降水变化、大气环流、GeoAI预测和知识点互动。

## 本地运行

```bash
pnpm install
pnpm dev
```

打开终端显示的网址，例如：

```text
http://127.0.0.1:5173/
```

## 本地构建

```bash
pnpm build:pages
```

构建产物会生成在 `dist` 文件夹。

## GitHub Pages 部署

1. 新建 GitHub 仓库，把本项目所有文件上传到仓库。
2. 进入仓库 `Settings` → `Pages`。
3. `Build and deployment` 的 `Source` 选择 `GitHub Actions`。
4. 推送到 `main` 或 `master` 分支后，`.github/workflows/deploy-github-pages.yml` 会自动构建并部署。
5. 部署完成后，在 Actions 的部署记录或 Pages 设置页查看公网网址。

如果仓库名是 `用户名.github.io`，访问地址通常是：

```text
https://用户名.github.io/
```

如果仓库名是普通项目名，访问地址通常是：

```text
https://用户名.github.io/仓库名/
```

## Netlify 部署

1. 登录 Netlify。
2. 选择从 GitHub 导入该仓库。
3. Netlify 会读取 `netlify.toml`。
4. 构建命令：`pnpm build:pages`
5. 发布目录：`dist`

部署成功后会得到类似：

```text
https://xxxx.netlify.app/
```

## Vercel 部署

1. 登录 Vercel。
2. 导入 GitHub 仓库。
3. Vercel 会读取 `vercel.json`。
4. 构建命令：`pnpm build:pages`
5. 输出目录：`dist`

部署成功后会得到类似：

```text
https://xxxx.vercel.app/
```

## 离线交付

如果只是发给客户离线使用，可以发送 `客户本地可打开_全部资料打包.zip`，客户解压后双击 `open.html`。

## 注意

- 本项目不依赖后端服务。
- 不调用真实付费 AI 接口，AI分析为前端规则模拟。
- 如部署到普通项目仓库，已使用 `--base ./`，可以兼容 GitHub Pages 的子路径访问。
