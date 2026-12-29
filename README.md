# EditFlow3D

**AAAI 2027 · Oral Presentation**

[Interactive project page](https://abyss7893.github.io/EditFlow3D/) · [论文摘要](https://arxiv.org/abs/2608.03179) · [论文及附录](https://arxiv.org/pdf/2608.03179)

这是论文展示用的静态网站。站点自带全部 16 组模型、预览图、字体和渲染库。运行时只请求当前选中的一对 GLB，无需安装 npm 依赖或运行推理服务。

## 本地预览

在 macOS 上双击 `preview.command`。脚本用 Python 3 选择一个空闲本地端口，在默认浏览器中打开页面。关闭终端或按 Ctrl+C 即可结束预览。也可以在项目目录的终端运行以下命令。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

在浏览器访问 [本机预览](http://127.0.0.1:8765/)。请使用 HTTP 预览，以便浏览器能加载脚本和模型。

## 部署到 GitHub Pages

1. 使用独立仓库，把本目录的内容放在仓库根目录。`index.html`、`.nojekyll`、`style.css` 和 `assets/`、`vendor/`、`js/` 应位于同一级。请保留字体及第三方库的许可证。
2. 提交到发布分支，在仓库的 **Settings → Pages → Build and deployment** 选择 **Deploy from a branch**，指定该分支和 **/(root)**，保存。
3. 打开 GitHub 提供的站点地址。站点用相对路径加载资源，可部署在仓库子路径。网页用的单个文件均小于 9 MB。无需上传原始模型或压缩包。

[GitHub Pages 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 查看与调整

- 选择缩略图或使用左右切换按钮。分享当前地址可以直达对应案例，例如 `?case=7` 表示原素材中的 case7。
- 拖动任一模型控制两侧视角。手动拖动会暂停旋转，点击播放按钮继续。使用加减键缩放，双击或点击复位按钮恢复初始视角。全屏模式可以用 Esc 退出。手机竖屏进入全屏后，前后模型上下排列。
- 选中画布后，方向键可旋转，空格切换播放，Home 重置视角。系统启用减少动态效果时，初始状态为暂停。
- 3D 交互需要 WebGL 2。下载失败或设备不支持时，页面保留同角度静态预览。点击 Retry 3D 可重试。
- 修改 `js/cases.js` 即可调整案例顺序、初始角度、图号、参考图和编辑文字。列表中的 id 对应素材文件夹，页面上的计数器对应展示顺序。调整顺序不会改变案例链接。
- `js/renderer.js` 管理相机、光照和双视口渲染。模型使用同一坐标原点和缩放，避免删除部件后单独居中造成错位。`js/page.js` 管理交互和论文表 1 的数据。
- `assets/models/caseN/before.glb` 和 `assets/models/caseN/after.glb`（N 为原始编号 1 至 16） 是经过网格简化、量化、Meshopt 编码和纹理压缩的网页副本。定量结果引用论文原表。展示用副本不适合作为重新计算指标的输入。

## 案例出处

论文图号对应 arXiv 版本 2608.03179v1，展示文案做了少量语法及标点整理。下面的编号沿用原文件夹。

| 案例 | 编辑内容 | 依据 |
| --- | --- | --- |
| 01 | 替换龙翼 | 图 2，使用提供的 wing.png、image.png 和 edit.png |
| 02 | 花盆换成南瓜 | 图 C1 |
| 03 | 蓝色头巾换成金属头盔 | 按模型差异描述 |
| 04 | 移除头部 | 图 4 |
| 05 | 地球仪底座换成木质底座 | 图 4 |
| 06 | 左前轮换成带金属包边的三角轮 | 按模型差异描述 |
| 07 | 狼牙棒换成红玫瑰 | 图 1，花束参考图提取自论文 |
| 08 | 赛车里的鸡换成狐狸 | 图 1 的狐狸分支 |
| 09 | 移除头冠 | 图 C2 |
| 10 | 骨杖换成木杖 | 图 1 |
| 11 | 腰间的铁砧换成双刃斧 | 按模型差异描述 |
| 12 | 移除黑色围巾 | 指令来自图 3。展示模型改用颈部已修正的 `ours_neck_fixed.glb` |
| 13 | 左侧水母换成章鱼 | 图 3 |
| 14 | 顶部蓝花换成紫色郁金香 | 图 3 |
| 15 | 尖齿前铲换成圆弧形前铲 | 图 3 |
| 16 | 浴缸换成桌子 | 图 1，输入文件为 model.glb |

案例 03、06、11 未在公开论文中找到原始指令，页面标为 **Edit description**，并注明 **Described from the 3D pair**。

## 素材和依赖

论文图 1 中的花束和图 2 来自 Rui Nie 等人的 [EditFlow3D](https://arxiv.org/abs/2608.03179)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 裁切和转码。模型和龙翼图片来自所提供的展示素材。第三方资产的权利归各自权利人。

- `vendor/scene.js` 内含 Three.js 0.180.0、GLTFLoader、RoomEnvironment 和 meshoptimizer 0.25.0 的解码器。许可证见 `vendor/`。
- Inter 和 Manrope 字体的许可证见 `assets/fonts/`。
