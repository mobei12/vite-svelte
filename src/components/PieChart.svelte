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
        text: '市场份额分布',
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: '15%'
      },
      series: [
        {
          name: '市场份额',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {d}%'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          labelLine: {
            show: true
          },
          data: [
            { value: 1048, name: '产品A', itemStyle: { color: '#5470c6' } },
            { value: 735, name: '产品B', itemStyle: { color: '#91cc75' } },
            { value: 580, name: '产品C', itemStyle: { color: '#fac858' } },
            { value: 484, name: '产品D', itemStyle: { color: '#ee6666' } },
            { value: 300, name: '产品E', itemStyle: { color: '#73c0de' } }
          ]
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
