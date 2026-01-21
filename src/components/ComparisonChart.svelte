<script>
  import { onMount, onDestroy } from 'svelte'
  import * as echarts from 'echarts'

  // 组件属性
  export let title = '数据对比'
  export let dates = []
  export let data1 = []
  export let data2 = []
  export let label1 = '系列1'
  export let label2 = '系列2'
  export let purchasePoints = []  // 采购标注点数据

  let chartContainer
  let chartInstance = null
  let isFullscreen = false

  // 初始化图表
  onMount(() => {
    chartInstance = echarts.init(chartContainer)
    updateChart()

    // 响应式调整图表大小并重新计算graphic位置
    const handleResize = () => {
      if (chartInstance) {
        chartInstance.resize()
        // 重新计算并更新graphic元素位置
        setTimeout(() => {
          const graphicElements = generateGraphicElements()
          chartInstance.setOption({
            graphic: graphicElements
          })
        }, 50)
      }
    }
    window.addEventListener('resize', handleResize)

    // ESC键退出全屏
    const handleKeydown = (e) => {
      if (e.key === 'Escape' && isFullscreen) {
        closeFullscreen()
      }
    }
    window.addEventListener('keydown', handleKeydown)

    // 返回清理函数
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKeydown)
    }
  })

  // 生成采购标注点数据（使用散点+标签方式，避免重叠）
  function generatePurchaseScatterData() {
    if (!purchasePoints || purchasePoints.length === 0) {
      return []
    }
    
    return purchasePoints
      .filter(point => point.dateIndex >= 0 && point.dateIndex < data1.length)
      .map((point, index) => {
        const priceValue = data1[point.dateIndex]
        const items = point.items || [{ quantity: point.quantity, amount: point.amount, note: point.note }]
        const dateName = dates[point.dateIndex]  // 使用日期名称
        
        // 格式化显示文本
        let displayText = ''
        items.forEach((item, idx) => {
          const notePrefix = item.note ? item.note + ' ' : ''
          displayText += notePrefix + item.quantity + 'pcs ' + item.amount + '(usd)'
          if (idx < items.length - 1) {
            displayText += '\n'
          }
        })
        
        return {
          value: [dateName, priceValue],  // 使用日期名称作为x值
          displayText: displayText,
          itemCount: items.length,
          _index: index
        }
      })
  }

  // 获取采购标点对应的时间索引列表
  function getPurchaseTimeIndexes() {
    if (!purchasePoints || purchasePoints.length === 0) {
      return []
    }
    return purchasePoints
      .filter(point => point.dateIndex >= 0 && point.dateIndex < data1.length)
      .map(point => point.dateIndex)
  }

  // 生成价格数值标记点（在采购时间点显示价格数值）
  function generatePriceMarkPoints(dataArray, color, isLine1 = true) {
    const indexes = getPurchaseTimeIndexes()
    return indexes.map(idx => ({
      coord: [idx, dataArray[idx]],
      value: dataArray[idx],
      symbol: 'circle',
      symbolSize: isFullscreen ? 40 : 30,
      itemStyle: {
        color: color
      },
      label: {
        show: true,
        formatter: '{c}',
        fontSize: isFullscreen ? 46 : 12,
        color: '#fff',
        fontWeight: 'bold',
        backgroundColor: color,
        padding: [4, 8],
        borderRadius: 4,
        position: isLine1 ? 'top' : 'bottom'
      }
    }))
  }

  // 生成引导线标签的graphic元素
  function generateGraphicElements() {
    if (!chartInstance || !purchasePoints || purchasePoints.length === 0) {
      return []
    }
    
    const elements = []
    const validPoints = purchasePoints.filter(p => p.dateIndex >= 0 && p.dateIndex < data1.length)
    
    // 获取grid区域的像素范围（确保标签在图表内）
    const gridRect = chartInstance.getModel().getComponent('grid').coordinateSystem.getRect()
    const gridLeft = gridRect.x
    const gridRight = gridRect.x + gridRect.width
    const gridTop = gridRect.y
    const gridBottom = gridRect.y + gridRect.height
    
    // 用于记录已使用的Y位置，避免重叠
    const usedYPositions = { left: [], right: [] }
    const fontSize = isFullscreen ? 33 : 19
    const lineHeight = isFullscreen ? 32 : 18
    const padding = isFullscreen ? 6 : 4
    
    validPoints.forEach((point, index) => {
      const dateName = dates[point.dateIndex]
      const priceValue = data1[point.dateIndex]
      const items = point.items || [{ quantity: point.quantity, amount: point.amount, note: point.note }]
      
      // 格式化显示文本
      let displayText = ''
      let maxLineLength = 0
      items.forEach((item, idx) => {
        const notePrefix = item.note ? item.note + ' ' : ''
        const line = notePrefix + item.quantity + 'pcs ' + item.amount + '(usd)'
        displayText += line
        if (line.length > maxLineLength) {
          maxLineLength = line.length
        }
        if (idx < items.length - 1) {
          displayText += '\n'
        }
      })
      
      // 根据字符长度动态计算宽度（区分中英文）
      const lines = displayText.split('\n')
      let maxWidth = 0
      lines.forEach(line => {
        let lineWidth = 0
        for (const char of line) {
          // 中文及全角字符宽度约等于字体大小，英文和数字约0.6倍
          if (/[\u4e00-\u9fa5\uff00-\uffef]/.test(char)) {
            lineWidth += fontSize * 1.0
          } else {
            lineWidth += fontSize * 0.6
          }
        }
        if (lineWidth > maxWidth) {
          maxWidth = lineWidth
        }
      })
      const labelWidth = maxWidth + padding * 2
      
      // 获取数据点的像素坐标
      const pixelPos = chartInstance.convertToPixel({ seriesIndex: 0 }, [dateName, priceValue])
      if (!pixelPos) return
      
      const [x, y] = pixelPos
      
      // 判断标签放左边还是右边（根据数据点在grid中的位置）
      const isLeft = x > (gridLeft + gridRight) / 2
      const side = isLeft ? 'left' : 'right'
      
      // 计算文本行数来确定背景框高度
      const lineCount = displayText.split('\n').length
      const textHeight = lineCount * lineHeight + padding * 2
      const minGap = textHeight + 8
      
      // 计算标签Y位置，默认放在数据点上方，避免遮挡
      const verticalOffset = textHeight / 2 + (isFullscreen ? 25 : 15)
      let labelY = y - verticalOffset  // 默认在数据点上方
      
      // 如果上方空间不足，放到下方
      if (labelY - textHeight / 2 < gridTop) {
        labelY = y + verticalOffset
      }
      
      // 检查是否与已有标签重叠，如果重叠则向下移动
      for (const usedY of usedYPositions[side]) {
        if (Math.abs(labelY - usedY) < minGap) {
          labelY = usedY + minGap
        }
      }
      
      // 确保标签不超出grid边界
      if (labelY - textHeight / 2 < gridTop) {
        labelY = gridTop + textHeight / 2 + 5
      }
      if (labelY + textHeight / 2 > gridBottom) {
        labelY = gridBottom - textHeight / 2 - 5
      }
      
      usedYPositions[side].push(labelY)
      
      // 计算标签X位置（靠近数据点，偏移一定距离）
      const offsetX = isFullscreen ? 60 : 40
      const labelX = isLeft ? x - labelWidth - offsetX : x + offsetX
      
      // 确保标签不超出grid边界
      const finalLabelX = Math.max(gridLeft + 5, Math.min(labelX, gridRight - labelWidth - 5))
      
      // 引导线终点
      const endX = isLeft ? finalLabelX + labelWidth + 3 : finalLabelX - 3
      
      // 添加引导线（简单直线或折线）
      const needBend = Math.abs(labelY - y) > 20
      const linePoints = needBend 
        ? [[x, y], [endX, labelY]]  // 斜线直接连接
        : [[x, y], [endX, y]]       // 水平线
      
      elements.push({
        type: 'polyline',
        shape: {
          points: linePoints
        },
        style: {
          stroke: '#1565c0',  // 与边框颜色一致
          lineWidth: isFullscreen ? 3 : 2  // 加粗引导线
        },
        z: 100
      })
      
      // 添加数据点圆圈
      elements.push({
        type: 'circle',
        shape: {
          cx: x,
          cy: y,
          r: isFullscreen ? 8 : 6
        },
        style: {
          fill: '#1976d2',
          stroke: '#fff',
          lineWidth: 2
        },
        z: 101
      })
      
      // 添加标签背景框
      elements.push({
        type: 'rect',
        shape: {
          x: finalLabelX,
          y: labelY - textHeight / 2,
          width: labelWidth,
          height: textHeight,
          r: 4
        },
        style: {
          fill: 'rgba(232, 244, 253, 1)',  // 浅蓝色填充
          stroke: '#1565c0',  // 深蓝色边框
          lineWidth: isFullscreen ? 3 : 2,  // 加粗边框
          shadowBlur: 8,
          shadowColor: 'rgba(0, 0, 0, 0.35)',
          shadowOffsetX: 2,
          shadowOffsetY: 2
        },
        z: 102
      })
      
      // 添加标签文字
      elements.push({
        type: 'text',
        style: {
          x: finalLabelX + padding,
          y: labelY,
          text: displayText,
          fontSize: fontSize,
          fontWeight: 'bold',
          fill: '#1a1a1a',  // 接近纯黑，提高对比度
          textAlign: 'left',
          textVerticalAlign: 'middle',
          lineHeight: lineHeight
        },
        z: 103
      })
    })
    
    return elements
  }

  // 更新图表配置
  function updateChart() {
    if (!chartInstance) return

    // 生成采购散点数据
    const purchaseScatterData = generatePurchaseScatterData()
    
    // 生成两条线在采购时间点的价格标记
    const line1PriceMarks = generatePriceMarkPoints(data1, '#5470c6', true)
    const line2PriceMarks = generatePriceMarkPoints(data2, '#ee6666', false)

    const option = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: isFullscreen ? 48 : 16,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        },
        formatter: function(params) {
          if (!Array.isArray(params)) {
            return null
          }
          
          let result = params[0].axisValue + '<br/>'
          params.forEach(item => {
            if (item.seriesType === 'line' && item.value !== null && item.value !== undefined) {
              result += `${item.marker} ${item.seriesName}: ${item.value}<br/>`
            }
          })
          
          return result
        }
      },
      toolbox: {
        feature: {
          restore: {
            title: '还原'
          },
          saveAsImage: {
            title: '保存为图片'
          },
          magicType: {
            type: ['line', 'bar'],
            title: {
              line: '切换为折线图',
              bar: '切换为柱状图'
            }
          }
        },
        right: '5%',
        top: '5%'
      },
      legend: {
        data: ['三星 ' + title + ' 现货价', label2],
        top: isFullscreen ? '8%' : '12%',
        icon: 'line',
        textStyle: {
          fontSize: isFullscreen ? 48 : 16
        }
      },
      grid: {
        left: '3%',
        right: '20%',
        bottom: '3%',
        top: isFullscreen ? '15%' : '20%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: {
          rotate: 45,
          fontSize: isFullscreen ? 34 : 18,
          interval: 1
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          fontSize: isFullscreen ? 34 : 20
        },
        axisLine: {
          show: true
        },
        splitLine: {
          show: true
        }
      },
      series: [
        {
          name: '三星 ' + title + ' 现货价',
          type: 'line',
          data: data1,
          smooth: true,
          symbol: 'circle',
          symbolSize: isFullscreen ? 8 : 6,
          itemStyle: {
            color: '#5470c6'
          },
          lineStyle: {
            width: isFullscreen ? 8 : 6
          },
          connectNulls: true,
          markPoint: {
            data: line1PriceMarks,
            label: {
              fontSize: isFullscreen ? 20 : 12
            }
          }
        },
        {
          name: label2,
          type: 'line',
          data: data2,
          smooth: true,
          symbol: 'circle',
          symbolSize: isFullscreen ? 8 : 6,
          itemStyle: {
            color: '#ee6666'
          },
          lineStyle: {
            width: isFullscreen ? 8 : 6
          },
          connectNulls: true,
          markPoint: {
            data: line2PriceMarks
          }
        },
        // 采购标点散点系列（只显示数据点，标签用graphic绑制）
        {
          name: '采购记录',
          type: 'scatter',
          data: purchaseScatterData,
          symbol: 'none',  // 不显示默认symbol，用graphic绑制
          z: 10
        }
      ]
    }

    chartInstance.setOption(option, true)
    
    // 等待渲染完成后添加graphic元素
    setTimeout(() => {
      if (chartInstance) {
        chartInstance.resize()
        // 生成并添加引导线标签
        const graphicElements = generateGraphicElements()
        chartInstance.setOption({
          graphic: graphicElements
        })
      }
    }, 100)
  }

  // 打开全屏
  function openFullscreen() {
    isFullscreen = true
    setTimeout(() => {
      updateChart()
    }, 100)
  }

  // 关闭全屏
  function closeFullscreen() {
    isFullscreen = false
    setTimeout(() => {
      updateChart()
    }, 100)
  }

  // 组件销毁时清理图表实例
  onDestroy(() => {
    if (chartInstance) {
      chartInstance.dispose()
      chartInstance = null
    }
  })
</script>

<div class="chart-wrapper" class:fullscreen={isFullscreen}>
  <div class="chart" bind:this={chartContainer} on:dblclick={openFullscreen}></div>
  
  {#if isFullscreen}
    <button class="close-btn" on:click={closeFullscreen}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
      关闭
    </button>
    <div class="fullscreen-overlay" on:click={closeFullscreen}></div>
  {/if}
</div>

<style>
  .chart-wrapper {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .chart {
    width: 100%;
    height: 100%;
    min-height: 300px;
    cursor: pointer;
  }

  .chart-wrapper.fullscreen {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: #f5f5f5;
    z-index: 9999;
    padding: 2rem;
    box-sizing: border-box;
  }

  .chart-wrapper.fullscreen .chart {
    width: 100%;
    height: 100%;
    cursor: default;
    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }

  .fullscreen-overlay {
    display: none;
  }

  .close-btn {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 10000;
    background: #ee6666;
    color: white;
    border: none;
    padding: 12px 24px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 16px;
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 4px 12px rgba(238, 102, 102, 0.4);
    transition: all 0.3s ease;
  }

  .close-btn:hover {
    background: #d94545;
    transform: scale(1.05);
    box-shadow: 0 6px 16px rgba(238, 102, 102, 0.5);
  }

  .close-btn svg {
    width: 20px;
    height: 20px;
  }

</style>
