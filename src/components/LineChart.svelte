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
        text: '月度销售数据',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: ['产品A', '产品B'],
        top: '10%'
      },
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月']
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '产品A',
          type: 'line',
          data: [120, 200, 150, 80, 70, 110, 130],
          smooth: true,
          itemStyle: {
            color: '#5470c6'
          }
        },
        {
          name: '产品B',
          type: 'line',
          data: [60, 120, 100, 140, 90, 130, 150],
          smooth: true,
          itemStyle: {
            color: '#91cc75'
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
