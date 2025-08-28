import { ref, computed } from 'vue'
import { getAllPositions, type Position } from '@/api/users'

// 注意：完全依赖API接口返回的数据，不再支持自定义职位

// 响应式的职位数据
const apiPositions = ref<string[]>([])
const isLoadingPositions = ref(false)
const hasLoadedPositions = ref(false)

// 从API加载职位列表
export const loadPositionsFromAPI = async (): Promise<void> => {
  if (isLoadingPositions.value || hasLoadedPositions.value) {
    return
  }
  
  isLoadingPositions.value = true
  try {
    console.log('[positionUtils] 开始从API加载职位列表')
    const response = await getAllPositions()
    
    if (response && response.data && Array.isArray(response.data)) {
      // 将对象数组转换为字符串数组，提取 name 字段
      apiPositions.value = response.data.map((position: Position) => {
        // 提取职位名称
        return position.name
      })
      hasLoadedPositions.value = true
      console.log('[positionUtils] API职位列表加载成功:', apiPositions.value)
    } else {
      console.warn('[positionUtils] API返回的职位数据格式不正确:', response)
      // API数据格式不正确时，使用默认职位
      apiPositions.value = []
    }
  } catch (error) {
    console.error('[positionUtils] 加载API职位列表失败，将使用默认职位:', error)
    apiPositions.value = []
  } finally {
    isLoadingPositions.value = false
  }
}

// 计算所有职位选项（仅使用API职位）
export const allPositions = computed(() => {
  // 只使用API接口返回的职位数据
  return [...apiPositions.value]
})

// 注意：已移除自定义职位相关功能

// 注意：已移除getDefaultPositions函数，不再提供预设职位数据

// 获取API职位列表
export function getAPIPositions(): string[] {
  return [...apiPositions.value]
}

// 获取职位数据状态
export function getPositionStatus() {
  return {
    isLoading: isLoadingPositions.value,
    hasLoaded: hasLoadedPositions.value,
    apiPositionsCount: apiPositions.value.length,
    totalPositionsCount: allPositions.value.length
  }
}