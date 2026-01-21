/**
 * CSV数据解析工具
 * 从CSV文件中提取数据并分组处理，包含采购标注点数据
 */

/**
 * 清理数据值，移除特殊字符并转换为数值
 * @param {string} value - 原始数据值
 * @returns {number|null} - 清理后的数值，无效值返回null
 */
function cleanValue(value) {
  if (!value || value.trim() === '') {
    return null
  }
  
  // 移除加号和空格
  const cleaned = value.replace(/\+/g, '').trim()
  const num = parseFloat(cleaned)
  
  return isNaN(num) ? null : num
}

/**
 * 清理采购数量值，提取数字部分（处理带括号备注的情况）
 * 例如: "1300（拆新）" -> 1300, "2870（长鑫）" -> 2870
 * @param {string} value - 原始数据值
 * @returns {Object|null} - 包含数量和备注的对象，无效值返回null
 */
function cleanPurchaseQuantity(value) {
  if (!value || value.trim() === '') {
    return null
  }
  
  const trimmed = value.trim()
  
  // 匹配数字和可能的括号备注
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*[（(]?([^）)]*)[）)]?$/)
  
  if (match) {
    return {
      quantity: parseFloat(match[1]),
      note: match[2] || ''
    }
  }
  
  // 尝试直接解析数字
  const num = parseFloat(trimmed)
  if (!isNaN(num)) {
    return {
      quantity: num,
      note: ''
    }
  }
  
  return null
}

/**
 * 解析CSV数据
 * @param {string} csvText - CSV文件内容
 * @returns {Object} - 包含日期、分组数据和采购标注点的对象
 */
export async function parseCSV(csvText) {
  const allLines = csvText.split('\n')
  
  if (allLines.length < 2) {
    throw new Error('CSV文件格式错误：数据不足')
  }
  
  // 查找"采购现货时间"行，用于分割价格数据和采购数据
  let purchaseStartIndex = -1
  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i].includes('采购现货时间')) {
      purchaseStartIndex = i
      break
    }
  }
  
  // 解析表头
  const headers = allLines[0].split(',')
  
  // 从F列开始提取列名（索引5开始）
  // F&G, H&I, J&K, L&M, N&O, P&Q
  const groupConfigs = [
    { startIndex: 5, label1: headers[5], label2: headers[6] },  // F&G: D5 32G
    { startIndex: 7, label1: headers[7], label2: headers[8] },  // H&I: D5 64G
    { startIndex: 9, label1: headers[9], label2: headers[10] }, // J&K: SATA 480G
    { startIndex: 11, label1: headers[11], label2: headers[12] }, // L&M: SATA 960G
    { startIndex: 13, label1: headers[13], label2: headers[14] }, // N&O: NVME 3.8T
    { startIndex: 15, label1: headers[15], label2: headers[16] }, // P&Q: NVME 7.68T
  ]
  
  // 提取价格趋势数据（从第2行到"采购现货时间"行之前）
  const priceEndIndex = purchaseStartIndex > 0 ? purchaseStartIndex : allLines.length
  const dates = []
  const rawData = []
  
  for (let i = 1; i < priceEndIndex; i++) {
    const line = allLines[i]
    if (!line || line.trim() === '') continue
    
    const cells = line.split(',')
    
    // 跳过空行（第一列为空）
    if (!cells[0] || cells[0].trim() === '') {
      continue
    }
    
    dates.push(cells[0].trim())
    rawData.push(cells)
  }
  
  // 解析采购数据（从"采购现货时间"行之后开始）
  const purchaseDataRaw = {}
  groupConfigs.forEach((_, index) => {
    purchaseDataRaw[index] = []
  })
  
  if (purchaseStartIndex > 0) {
    for (let i = purchaseStartIndex + 1; i < allLines.length; i++) {
      const line = allLines[i]
      if (!line || line.trim() === '') continue
      
      const cells = line.split(',')
      const date = cells[0] ? cells[0].trim() : ''
      
      // 跳过标题行（包含"采购"关键字但没有日期数据）
      if (!date || date.includes('采购')) continue
      
      // 遍历每个产品组，检查是否有采购数据
      groupConfigs.forEach((config, groupIndex) => {
        const quantityStr = cells[config.startIndex]
        const amountStr = cells[config.startIndex + 1]
        
        const quantityData = cleanPurchaseQuantity(quantityStr)
        const amount = cleanValue(amountStr)
        
        if (quantityData && amount !== null) {
          // 查找日期在价格趋势数据中的索引
          const dateIndex = dates.indexOf(date)
          
          purchaseDataRaw[groupIndex].push({
            date: date,
            dateIndex: dateIndex,
            quantity: quantityData.quantity,
            amount: amount,
            note: quantityData.note
          })
        }
      })
    }
  }
  
  // 合并同一天的多条采购记录
  const purchaseData = {}
  groupConfigs.forEach((_, index) => {
    const rawList = purchaseDataRaw[index]
    const mergedMap = {}
    
    rawList.forEach(item => {
      const key = item.dateIndex
      if (mergedMap[key]) {
        // 合并到已有记录
        mergedMap[key].items.push({
          quantity: item.quantity,
          amount: item.amount,
          note: item.note
        })
      } else {
        // 新建记录
        mergedMap[key] = {
          date: item.date,
          dateIndex: item.dateIndex,
          items: [{
            quantity: item.quantity,
            amount: item.amount,
            note: item.note
          }]
        }
      }
    })
    
    // 转换为数组格式
    purchaseData[index] = Object.values(mergedMap)
  })
  
  // 构建分组数据
  const groups = groupConfigs.map((config, index) => {
    const data1 = []
    const data2 = []
    
    rawData.forEach(row => {
      data1.push(cleanValue(row[config.startIndex]))
      data2.push(cleanValue(row[config.startIndex + 1]))
    })
    
    return {
      title: config.label1.replace('三星', '').replace('现货价', '').replace('现货参考价', '').trim(),
      label1: config.label1,
      label2: config.label2,
      data1,
      data2,
      purchasePoints: purchaseData[index] || []
    }
  })
  
  return {
    dates,
    groups
  }
}

/**
 * 从public目录加载CSV文件
 * @returns {Promise<Object>} - 解析后的数据对象
 */
export async function loadCSVData() {
  try {
    const response = await fetch('/data.csv')
    
    if (!response.ok) {
      throw new Error(`无法加载CSV文件: ${response.statusText}`)
    }
    
    const csvText = await response.text()
    return await parseCSV(csvText)
  } catch (error) {
    console.error('加载CSV数据失败:', error)
    throw error
  }
}
