<script>
  import { onMount } from 'svelte'
  import ComparisonChart from './components/ComparisonChart.svelte'
  import { loadCSVData } from './utils/dataParser.js'

  let loading = true
  let error = null
  let chartData = null

  // 加载数据
  onMount(async () => {
    try {
      chartData = await loadCSVData()
      loading = false
    } catch (err) {
      error = err.message
      loading = false
      console.error('数据加载失败:', err)
    }
  })
</script>

<main>
  <div class="title">三星现货价格与官价对比</div>
  
  {#if loading}
    <div class="loading">
      <p>正在加载数据...</p>
    </div>
  {:else if error}
    <div class="error">
      <p>数据加载失败: {error}</p>
      <p>请确保 public/data.csv 文件存在</p>
    </div>
  {:else if chartData}
    <div class="chart-container">
      {#each chartData.groups as group}
        <div class="chart-wrapper">
          <ComparisonChart 
            title={group.title}
            dates={chartData.dates}
            data1={group.data1}
            data2={group.data2}
            label1={group.label1}
            label2={group.label2}
            purchasePoints={group.purchasePoints}
          />
        </div>
      {/each}
    </div>
  {/if}
</main>

<style>
  main {
    max-width: 97vw;
    height: 100vh;
    padding: 1rem;
    text-align: center;
    box-sizing: border-box;
  }

  .title {
    color: #333;
    font-size: 2.5em;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .loading,
  .error {
    padding: 3rem;
    font-size: 1.2em;
    color: #666;
  }

  .error {
    color: #e74c3c;
    background: #ffe5e5;
    border-radius: 8px;
    margin: 2rem auto;
    max-width: 600px;
  }

  .chart-container {
    display: grid;
    grid-template-rows: repeat(2, 1fr);
    grid-template-columns: repeat(3, minmax(500px, 1fr));
    gap: 1rem;
    margin-top: 1rem;
    height: calc(100vh - 6rem);
  }

  .chart-wrapper {
    background: white;
    border-radius: 12px;
    padding: 0.5rem;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    min-height: 0;  /* 允许grid子项缩小 */
  }

  @media (max-width: 1200px) {
    .chart-container {
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
    }
  }

  @media (max-width: 768px) {
    main {
      padding: 1rem;
    }

    h1 {
      font-size: 1.8em;
    }

    .chart-container {
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
  }
</style>
