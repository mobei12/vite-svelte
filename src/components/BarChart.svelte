<script>
  import { onMount, onDestroy } from 'svelte'
  import * as echarts from 'echarts'

  let chartContainer
  let chartInstance = null

  // 初始化图表
  onMount(() => {
    chartInstance = echarts.init(chartContainer)
    
    // 配置图表选项
    const option = {
      title: {
        text: '各部门员工数量',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      xAxis: {
        type: 'category',
        data: ['研发部', '市场部', '销售部', '人事部', '财务部']
      },
      yAxis: {
        type: 'value',
        name: '人数'
      },
      series: [
        {
          name: '员工数',
          type: 'bar',
          data: [45, 28, 52, 15, 20],
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#83bff6' },
              { offset: 0.5, color: '#188df0' },
              { offset: 1, color: '#188df0' }
            ])
          },
          emphasis: {
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#2378f7' },
                { offset: 0.7, color: '#2378f7' },
                { offset: 1, color: '#83bff6' }
              ])
            }
          }
        }
      ]
    }

    chartInstance.setOption(option)

    // 响应式调整图表大小
    const handleResize = () => {
      chartInstance.resize()
    }
    window.addEventListener('resize', handleResize)

    // 返回清理函数
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  })

  // 组件销毁时清理图表实例
  onDestroy(() => {
    if (chartInstance) {
      chartInstance.dispose()
    }
  })
</script>

<div class="chart" bind:this={chartContainer}></div>

<style>
  .chart {
    width: 100%;
    height: 400px;
  }
</style>
