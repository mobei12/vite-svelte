# ECharts + Vite + Svelte 项目

这是一个基于 Vite、Svelte 和 ECharts 构建的现代化前端项目。

## ✨ 特性

- ⚡️ **Vite** - 快速的开发服务器和构建工具
- 🎯 **Svelte** - 轻量级且高性能的前端框架
- 📊 **ECharts** - 强大的数据可视化图表库
- 🎨 **现代化 UI** - 精美的渐变色和动画效果

## 📦 安装依赖

```bash
npm install
```

## 🚀 运行项目

### 开发模式

```bash
npm run dev
```

项目将在 http://localhost:3000 自动打开

### 生产构建

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 📊 包含的图表示例

1. **折线图** - 展示月度销售数据趋势
2. **柱状图** - 展示各部门员工数量分布
3. **饼图** - 展示市场份额分布

## 🛠️ 技术栈

- [Vite](https://vitejs.dev/) - 构建工具
- [Svelte](https://svelte.dev/) - 前端框架
- [ECharts](https://echarts.apache.org/) - 图表库

## 📁 项目结构

```
echartsTest/
├── src/
│   ├── components/
│   │   ├── LineChart.svelte    # 折线图组件
│   │   ├── BarChart.svelte     # 柱状图组件
│   │   └── PieChart.svelte     # 饼图组件
│   ├── App.svelte              # 主组件
│   ├── main.js                 # 入口文件
│   └── app.css                 # 全局样式
├── index.html                  # HTML 模板
├── vite.config.js              # Vite 配置
├── svelte.config.js            # Svelte 配置
└── package.json                # 项目配置
```

## 💡 使用说明

### 创建新的图表组件

1. 在 `src/components/` 目录下创建新的 `.svelte` 文件
2. 导入 ECharts 库：`import * as echarts from 'echarts'`
3. 使用 Svelte 的生命周期钩子初始化图表：

```javascript
import { onMount, onDestroy } from 'svelte'
import * as echarts from 'echarts'

let chartContainer
let chartInstance = null

onMount(() => {
  chartInstance = echarts.init(chartContainer)
  const option = {
    // 你的图表配置
  }
  chartInstance.setOption(option)
})

onDestroy(() => {
  if (chartInstance) {
    chartInstance.dispose()
  }
})
```

### 响应式图表

所有图表组件都已配置了自动响应式调整，当窗口大小改变时，图表会自动调整大小。

## 🎯 下一步

- 添加更多图表类型（地图、雷达图、散点图等）
- 实现数据动态更新
- 添加主题切换功能
- 集成 API 数据源

## 📝 许可

MIT
