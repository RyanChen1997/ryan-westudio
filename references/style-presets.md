# 开源版内置模板

| 名称 | 模板 ID |
| --- | --- |
| 杏暖手记 | `apricot-notes` |
| 脑机周刊 | `bci-weekly` |
| 京华艺历 | `beijing-art-calendar` |
| 蓝序手册 | `blue-sequence` |
| 陶白雅集 | `ceramic-exhibition` |
| 朱砂序章 | `cinnabar-chapters` |
| 咖啡对谈 | `coffee-dialogue` |
| 星野长卷 | `cosmos-story` |
| 晴蓝深读 | `cyan-report` |
| 月白诗笺 | `moonlit-copybook` |
| 金阙云游 | `palace-guide` |
| 坪山蓝金 | `pingshan-blue-gold` |
| 珞樱春讯 | `sakura-campus` |
| 春日观展 | `spring-art-guide` |
| 威雅野餐 | `wycombe-picnic` |
| 小米新章 | `xiaomi-keynote` |
| 丁香紫笺 | `seneasy-lilac-notes` |
| 澄蓝细线 | `seneasy-blue-rule` |
| 紫序简报 | `violet-field-notes` |
| 琥珀暖金（活动节庆） | `amber-festival` |
| 蓝调色卡（创意版式） | `blue-swatches` |
| 松绿橙日（创意版式） | `pine-orange-poster` |
| 斜号黑白（清新简约） | `ink-chapter` |
| 草野黑胶（创意版式） | `grass-vinyl` |

可用 CLI 的 `--preset <ID>` 指定，或在编辑器右侧按「企业政务」「清新简约」「活动节庆」「创意版式」筛选。分类按钮只筛选卡片，点卡片才应用模板。不指定时通常用「澄蓝细线」；科技、商务、AI 内容优先用「蓝序手册」。

「草野黑胶」可选青野、潮汐、暮樱、落日和暮霭。提示卡内的一级标题与末段组成唱片封面，引用内的照片配专辑卡。普通正文图片居中占宽 90%，两侧留白。

主动换模板保留文字、层级、卡片内容和配图，但会重置视觉微调（含图片大小）、页边距和纯装饰块。恢复项目不会重置这些微调；如果保存时的模板不在当前开源版目录中，会换成可用样式，保留正文与图片，不重跑原文校验。「公众号蓝黄线框」回退至「蓝序手册」，使用旧个人模板 `user-violet-field-notes`、`user-amber-festival`、`user-blue-swatches`、`user-pine-orange-poster`、`user-ink-chapter`、`user-grass-vinyl` 的项目恢复到同款内置版式，其余不可用模板回退至「澄蓝细线」。
