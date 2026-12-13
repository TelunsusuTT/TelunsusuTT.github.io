# 谭诚 · 放映室

[进入个人作品集](https://telunsusutt.github.io/) · [中文作品速览](https://telunsusutt.github.io/brief.html) · [发布记录](https://github.com/TelunsusuTT/TelunsusuTT.github.io/actions/workflows/pages.yml)

首页展示个人简介和代表作。访客可以展开作品目录、实机片段或个人经历，也可以直接分享已选作品和章节的链接。中文速览支持单次请求阅读和单页 PDF 下载。

## 本地预览

在仓库根目录运行以下命令，然后打开 http://127.0.0.1:8000/ 。

```sh
python3 scripts/build_site.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

编辑 index.html、项目页及其脚本。新增公开素材时更新 scripts/build_site.py 的发布清单。修改中文速览后，用 Chrome 打开 brief.html，选择 A4、100% 缩放、启用背景并关闭页眉页脚，导出覆盖 cheng-tan-portfolio.pdf。

## 发布与回退

[v1.0](https://github.com/TelunsusuTT/TelunsusuTT.github.io/tree/v1.0) 保存了此次简化前已发布的放映室。检出该标签并按上面的构建步骤可重现该版本。

拉取请求与 main 推送均运行触屏回归。Chrome 覆盖 320 和 412 像素宽的手机，WebKit 覆盖 390 像素宽的 iPhone 和 768、820 像素宽的 iPad，每种尺寸各测横屏与竖屏。检查包含五页布局、旋转、点选项目、视频播放与定格、模型切换视角及简介展开。失败的触屏用例会阻止部署，截图可在该次 Actions 的 artifacts 中下载。推送或合并至 main 后，GitHub Actions 部署同一份测试产物，核对线上提交号、页面及 PDF。要恢复旧版本，在 main 上还原相应提交并推送。
