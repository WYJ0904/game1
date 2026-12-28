# 第三方声明

[程序代码许可](LICENSE)及 [WYJ0904 署名条款](NOTICE) 不替换第三方许可。
下列依赖来自 [package-lock.json](package-lock.json)，均保留 MIT 许可。

| 包 | 版权声明 |
| --- | --- |
| react、react-dom、scheduler | Copyright (c) Meta Platforms, Inc. and affiliates. |
| react-router、react-router-dom | Copyright (c) React Training LLC 2015-2019, Remix Software Inc. 2020-2021, Shopify Inc. 2022-2023 |
| cookie | Copyright (c) 2012-2014 Roman Shtylman, 2015 Douglas Christopher Wilson |
| set-cookie-parser | Copyright (c) 2015 Nathan Friedly |
| @types/react、csstype（类型） | Copyright (c) Microsoft Corporation, Copyright (c) 2017-2018 Fredrik Nicol，分别对应前述两包 |

构建时 Vite 从实际打包的依赖生成 `dist/licenses/npm-runtime.md`。分发构建产物时请随附适用的完整许可和版权声明。
其他构建、开发和测试工具沿用各包的许可。依赖版本变化时请以对应版本的 LICENSE 文件为准。

抖音适配目录 `douyin/vendor/` 含官方模板的运行桥接、声明及辅助文件。模板来源见 [Task 21-A](docs/task21a-release-materials.md)。这些文件沿用原提供方条款，不把模板或 SDK 另授为 AGPL 或 CC BY。嵌入的 Noto Sans SC 子集保留 [SIL Open Font License 1.1 及版权声明](douyin/vendor/fonts/OFL-NotoSansSC.txt)。独立 Web 发行包不含这些抖音文件。

角色原画与设定表来自本作正式交付的 14 张 JPEG，保留原文件中的生成来源记录。设定表供开发参考，游戏运行包不加载这些原图。校验值见 [素材完整性检查](scripts/verify-media-assets.ts)。

[设计参考](DESIGN.md) 仅用于说明来源，不授予引用品牌、网站或其素材的权利。
独立创作内容的边界见 [ASSET_LICENSE.md](ASSET_LICENSE.md)。未确认来源的素材不得推定为开放许可。
