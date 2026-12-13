# Cheng Tan · 个人主页

[打开公开主页](https://telunsusutt.github.io/) · [查看发布记录](https://github.com/TelunsusuTT/TelunsusuTT.github.io/actions/workflows/pages.yml)

静态个人作品网站。首页收录运动工坊、翻面标本柜、卡带主机、放映室和个人号外。项目技术笔记、实机录像、三维展示和英文简介与页面一起发布。

[中文作品速览](https://telunsusutt.github.io/brief.html) 只需一次 HTML 请求即可阅读。页面提供一页可离线发送的 PDF。修改速览后，可在 Chrome 中打开 brief.html，选择 A4、100% 缩放、启用背景图形并关闭页眉页脚，导出覆盖 cheng-tan-portfolio.pdf。

## 本地预览

在仓库根目录运行以下两条命令，用浏览器打开 http://127.0.0.1:8000/ 。

```sh
python3 scripts/build_site.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

编辑仓库根目录的 HTML、CSS、JavaScript 和 media 素材。新增公开文件时更新 scripts/build_site.py 中的发布清单，再运行构建。dist 是生成目录。

## 发布与回退

拉取请求会运行静态构建和浏览器交互检查。推送或合并到 main 后，同一工作流会将通过检查的产物部署到 GitHub Pages。部署后还会匿名读取 revision.txt 并核对提交号，再逐一请求首页、五个版本、中文速览及其 PDF 附件。

在仓库的 Actions 页查看 Portfolio Pages 工作流。修复失败的提交后再次推送即可重试。要恢复之前的内容，在 main 上还原引入问题的提交并推送，恢复操作也会经过同一发布流程。
