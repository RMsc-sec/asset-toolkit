<picture>
  <source media="(prefers-color-scheme: dark)" srcset="icons/icon128.png">
  <img src="icons/icon128.png" width="128" height="128" align="right" alt="Asset Toolkit Logo">
</picture>

# Asset Toolkit

**域名IP资产分拣 · 文本去重处理 · 集合运算**

安全从业者效率工具 — Chrome 浏览器扩展，纯前端零依赖，一键安装即用。

[![Manifest](https://img.shields.io/badge/Manifest-V3-blue)](manifest.json)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Version](https://img.shields.io/badge/Version-1.0.0-brightgreen)](manifest.json)

---

## 🚀 快速开始

### 安装

1. 下载本项目或 `git clone`
2. 打开 Chrome → 地址栏输入 `chrome://extensions/`
3. 右上角开启 **「开发者模式」**
4. 点击 **「加载已解压的扩展程序」**
5. 选择 `asset-toolkit/` 目录
6. 点击工具栏图标 → **在独立标签页打开**

> 不再使用悬浮弹窗，工具在独立标签页持久运行，切换窗口不影响。

### 键盘快捷键

| 快捷键 | 功能 |
|---|---|
| `Ctrl + 1` | 切换到资产分拣 |
| `Ctrl + 2` | 切换到文本处理 |
| `Ctrl + 3` | 切换到集合运算 |
| `Ctrl + Enter` | 执行当前页面主操作 |

---

## ✨ 三大核心功能

### 🔍 1. 域名 / IP 资产分拣

输入混合资产文本，自动识别并分类输出：

| 分类 | 输出内容 | 示例 |
|---|---|---|
| **IP C 段** | 去重 .0/24 网段 | `192.168.1.0/24` |
| **URL 地址** | 完整 HTTP/HTTPS 链接 | `https://www.example.com/path` |
| **子域名** | 多级子域名列表 | `api.dev.example.com` |
| **主域名** | 注册域名（根域） | `example.com` |
| **IP 地址** | IPv4 + CIDR 地址 | `10.0.0.1`, `10.0.0.0/24` |

**特性：**
- 自动识别 `.co.uk`、`.com.cn` 等二级 TLD
- 支持 IP CIDR 格式（`/24`、`/16` 等）
- 支持从 URL 中提取域名/IP
- 每类结果独立复制/下载
- 全部结果一键打包下载

---

### 🧰 2. 文本处理工具箱

5 大分类 · 40+ 操作，折叠面板分组管理：

#### 🌐 IP与网络操作
| 子分类 | 操作 |
|---|---|
| 提取类 | `提取IP` `提取C段` `提取URL` `提取域名` |
| 批量运算 | `批量加/24` `批量加/16` `展开CIDR` |

#### 🧹 文本清理与提取
| 子分类 | 操作 |
|---|---|
| 字符过滤 | `去特殊字符` `去中文` `仅保留中文` |
| 正则替换 | `去除匹配` `仅保留匹配`（支持正则表达式） |
| 编解码 | `URL解码` `URL编码` |
| 前后缀 | `加前缀` `加后缀` `加前后` |

#### 📐 通用格式转换
| 子分类 | 操作 |
|---|---|
| 行列转换 | `行转逗号` `分隔符换行` |
| 行处理 | `去空行` `去首尾空格` `合并为一行` `添加行号` |
| 数据格式化 | `JSON压缩` `JSON格式化` |

#### 🔗 URL与IP专项处理
| 子分类 | 操作 |
|---|---|
| 头尾处理 | `去协议头` `去端口` |
| 协议补全 | `加http://` `加https://` |
| 域名路径 | `提取根域名` `目录分解` |

#### 📊 基础数据操作
| 子分类 | 操作 |
|---|---|
| 统计 | `重复统计` `行数统计` `字符统计` |
| 排序 | `排序(A-Z)` `倒序(Z-A)` |
| 调整 | `逆转顺序` `随机顺序` `去重` |

**特性：**
- 实时统计面板（总行数/去重后/重复行/空行/总字符）
- 重复统计含频次详情 `[N次]`
- 正则操作支持自定义表达式
- CIDR 展开自动计算网段内全部 IP（上限 65536 防止 OOM）
- 目录分解以树形结构展示 URL 路径

---

### 🧮 3. 文本集合运算

双集合数学运算，适合资产对比/差异分析：

| 运算 | 符号 | 说明 |
|---|---|---|
| 交集 | A ∩ B | 同时存在于 A 和 B |
| 差集 | A − B | 存在于 A 但不在 B 中 |
| 差集 | B − A | 存在于 B 但不在 A 中 |
| 并集 | A ∪ B | A 和 B 去重合并 |
| 对称差 | A △ B | 仅存在于一方的元素 |

**特性：**
- 实时集合基数统计（│A│、│B│、│A∩B│、│A−B│、│B−A│、│A∪B│）
- 结果自动去重排序
- 单键复制/下载

---

## 📁 项目结构

```
asset-toolkit/
├── manifest.json                Manifest V3 配置
├── background.js                Service Worker（图标点击→打开标签页）
├── fullpage.html                独立标签页全视口界面
├── fullpage.css                 全页版样式（自适应、响应式）
├── popup.html                   悬浮窗界面（保留兼容）
├── popup.css                    悬浮窗样式
├── popup.js                     主控制器（标签切换、快捷键）
├── utils/
│   └── common.js                通用工具（剪贴板/下载/正则/IP处理）
├── modules/
│   ├── asset-sorter.js          模块1: 域名IP资产分拣
│   ├── text-processor.js        模块2: 文本处理工具箱
│   └── set-operations.js        模块3: 集合运算
└── icons/                       应用图标 (16/48/128)
```

---

## 🛠️ 技术栈

- **纯前端** — HTML + CSS + Vanilla JS，零框架依赖
- **Manifest V3** — Chrome 最新扩展规范
- **Service Worker** — 点击图标打开独立标签页
- **CSS 设计** — Glass morphism + 微交互 + 响应式布局
- **Fisher-Yates 洗牌** — 随机顺序算法
- **IP 位运算** — CIDR 展开/网段计算

---

## 📄 License

MIT © 2025

---

## ⚠️ 免责声明

本工具仅供安全从业者在**合法授权**范围内进行资产梳理和数据处理使用。使用者需遵守所在地区法律法规，对自身行为承担全部责任。
