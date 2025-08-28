import { ref, computed, reactive, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import type { Ref } from 'vue'

// 排序项接口
export interface SortableItem {
  id: string | number
  sortOrder?: number
  [key: string]: any
}

// 排序变更记录
export interface SortChange {
  id: string | number
  oldIndex: number
  newIndex: number
  item: SortableItem
}

// 排序配置
export interface SortConfig {
  // 是否启用动画
  animation?: number
  // 是否允许跨组拖拽
  allowCrossGroup?: boolean
  // 拖拽组名称
  groupName?: string
  // 是否只读模式
  readonly?: boolean
  // 自动保存延迟(ms)
  autoSaveDelay?: number
  // 最大撤销步数
  maxUndoSteps?: number
}

// 排序历史记录
interface SortHistory {
  timestamp: number
  records: SortableItem[]
  changes: SortChange[]
  action: 'drag' | 'reset' | 'manual'
}

/**
 * 拖拽排序组合式函数
 * 提供完整的拖拽排序功能，包括状态管理、历史记录、自动保存等
 */
export function useDraggableSort<T extends SortableItem>(
  initialItems: Ref<T[]> | T[],
  config: SortConfig = {}
) {
  // 默认配置
  const defaultConfig: Required<SortConfig> = {
    animation: 200,
    allowCrossGroup: false,
    groupName: 'default',
    readonly: false,
    autoSaveDelay: 1000,
    maxUndoSteps: 10
  }

  const finalConfig = { ...defaultConfig, ...config }

  // 响应式状态
  const records = ref<T[]>(Array.isArray(initialItems) ? [...initialItems] : [...initialItems.value]) as Ref<T[]>
  const originalItems = ref<T[]>([]) as Ref<T[]>
  const isDragging = ref(false)
  const draggedItem = ref<T | null>(null)
  const changes = ref<SortChange[]>([])
  const history = ref<SortHistory[]>([])
  const currentHistoryIndex = ref(-1)
  const autoSaveTimer = ref<number | null>(null)
  const isLoading = ref(false)

  // 统计信息
  const stats = reactive({
    totalItems: 0,
    changedItems: 0,
    dragCount: 0,
    lastSaveTime: null as Date | null,
    averageDragTime: 0
  })

  // 拖拽性能监控
  const dragStartTime = ref(0)
  const dragTimes = ref<number[]>([])

  // 计算属性
  const hasChanges = computed(() => changes.value.length > 0)
  
  const canUndo = computed(() => currentHistoryIndex.value > 0)
  
  const canRedo = computed(() => currentHistoryIndex.value < history.value.length - 1)
  
  const sortedItems = computed(() => {
    return [...records.value].sort((a, b) => {
      const orderA = a.sortOrder ?? 999999
      const orderB = b.sortOrder ?? 999999
      return orderA - orderB
    })
  })

  const recordsWithIndex = computed(() => {
    return records.value.map((item, index) => ({
      ...item,
      currentIndex: index,
      originalIndex: originalItems.value.findIndex(orig => orig.id === item.id)
    }))
  })

  // 拖拽事件处理
  const onDragStart = (evt: any) => {
    if (finalConfig.readonly) return false
    
    isDragging.value = true
    dragStartTime.value = Date.now()
    draggedItem.value = evt.item?._underlying_vm_ || null
    stats.dragCount++
    
    // 添加拖拽开始的视觉反馈
    if (evt.item) {
      evt.item.classList.add('dragging')
    }
  }

  const onDragEnd = (evt: any) => {
    isDragging.value = false
    draggedItem.value = null
    
    // 记录拖拽时间
    const dragTime = Date.now() - dragStartTime.value
    dragTimes.value.push(dragTime)
    if (dragTimes.value.length > 10) {
      dragTimes.value.shift()
    }
    stats.averageDragTime = dragTimes.value.reduce((a, b) => a + b, 0) / dragTimes.value.length
    
    // 移除拖拽样式
    if (evt.item) {
      evt.item.classList.remove('dragging')
    }
    
    // 处理排序变更
    if (evt.newIndex !== evt.oldIndex) {
      handleSortChange(evt)
    }
  }

  const onDragMove = (evt: any) => {
    if (finalConfig.readonly) return false
    
    // 可以在这里添加拖拽移动时的逻辑
    return true
  }

  // 排序变更处理
  const handleSortChange = (evt: any) => {
    const { oldIndex, newIndex } = evt
    
    if (oldIndex === newIndex) return
    
    const movedItem = records.value[newIndex]
    if (!movedItem) return

    // 记录变更
    const change: SortChange = {
      id: movedItem.id,
      oldIndex,
      newIndex,
      item: { ...movedItem }
    }

    // 更新排序号
    updateSortOrders()
    
    // 添加到变更记录
    const existingChangeIndex = changes.value.findIndex(c => c.id === change.id)
    if (existingChangeIndex >= 0) {
      changes.value[existingChangeIndex] = change
    } else {
      changes.value.push(change)
    }

    // 添加到历史记录
    addToHistory('drag', [change])
    
    // 更新统计
    updateStats()
    
    // 自动保存
    if (finalConfig.autoSaveDelay > 0) {
      scheduleAutoSave()
    }
  }

  // 更新排序号
  const updateSortOrders = () => {
    records.value.forEach((item, index) => {
      item.sortOrder = index + 1
    })
  }

  // 手动排序
  const moveItem = (fromIndex: number, toIndex: number) => {
    if (finalConfig.readonly) return false
    
    if (fromIndex < 0 || fromIndex >= records.value.length || 
        toIndex < 0 || toIndex >= records.value.length) {
      return false
    }

    const item = records.value.splice(fromIndex, 1)[0]
    records.value.splice(toIndex, 0, item)
    
    updateSortOrders()
    
    const change: SortChange = {
      id: item.id,
      oldIndex: fromIndex,
      newIndex: toIndex,
      item: { ...item }
    }
    
    changes.value.push(change)
    addToHistory('manual', [change])
    updateStats()
    
    return true
  }

  // 批量移动
  const moveItems = (itemIds: (string | number)[], targetIndex: number) => {
    if (finalConfig.readonly) return false
    
    const moveChanges: SortChange[] = []
    const recordsToMove = records.value.filter(item => itemIds.includes(item.id))
    
    // 移除要移动的项目
    recordsToMove.forEach(item => {
      const index = records.value.findIndex(i => i.id === item.id)
      if (index >= 0) {
        moveChanges.push({
          id: item.id,
          oldIndex: index,
          newIndex: targetIndex,
          item: { ...item }
        })
        records.value.splice(index, 1)
      }
    })
    
    // 在目标位置插入
    records.value.splice(targetIndex, 0, ...recordsToMove)
    
    updateSortOrders()
    changes.value.push(...moveChanges)
    addToHistory('manual', moveChanges)
    updateStats()
    
    return true
  }

  // 排序到顶部/底部
  const moveToTop = (itemId: string | number) => {
    const index = records.value.findIndex(item => item.id === itemId)
    if (index > 0) {
      return moveItem(index, 0)
    }
    return false
  }

  const moveToBottom = (itemId: string | number) => {
    const index = records.value.findIndex(item => item.id === itemId)
    if (index >= 0 && index < records.value.length - 1) {
      return moveItem(index, records.value.length - 1)
    }
    return false
  }

  // 历史记录管理
  const addToHistory = (action: SortHistory['action'], changeList: SortChange[]) => {
    const historyItem: SortHistory = {
      timestamp: Date.now(),
      records: [...records.value],
      changes: [...changeList],
      action
    }
    
    // 如果当前不在历史记录末尾，删除后续记录
    if (currentHistoryIndex.value < history.value.length - 1) {
      history.value.splice(currentHistoryIndex.value + 1)
    }
    
    history.value.push(historyItem)
    currentHistoryIndex.value = history.value.length - 1
    
    // 限制历史记录数量
    if (history.value.length > finalConfig.maxUndoSteps) {
      history.value.shift()
      currentHistoryIndex.value--
    }
  }

  // 撤销/重做
  const undo = () => {
    if (!canUndo.value) return false
    
    currentHistoryIndex.value--
    const historyItem = history.value[currentHistoryIndex.value]
    
    if (historyItem) {
      records.value = [...historyItem.records] as T[]
      // 重新计算变更
      recalculateChanges()
      updateStats()
      ElMessage.success('已撤销操作')
      return true
    }
    
    return false
  }

  const redo = () => {
    if (!canRedo.value) return false
    
    currentHistoryIndex.value++
    const historyItem = history.value[currentHistoryIndex.value]
    
    if (historyItem) {
      records.value = [...historyItem.records] as T[]
      recalculateChanges()
      updateStats()
      ElMessage.success('已重做操作')
      return true
    }
    
    return false
  }

  // 重新计算变更
  const recalculateChanges = () => {
    const newChanges: SortChange[] = []
    
    records.value.forEach((item, newIndex) => {
      const originalIndex = originalItems.value.findIndex(orig => orig.id === item.id)
      if (originalIndex >= 0 && originalIndex !== newIndex) {
        newChanges.push({
          id: item.id,
          oldIndex: originalIndex,
          newIndex,
          item: { ...item }
        })
      }
    })
    
    changes.value = newChanges
  }

  // 重置排序
  const resetSort = () => {
    if (originalItems.value.length === 0) return false
    
    records.value = [...originalItems.value]
    changes.value = []
    
    addToHistory('reset', [])
    updateStats()
    
    ElMessage.success('已重置排序')
    return true
  }

  // 应用排序
  const applySort = (sortFunction: (a: T, b: T) => number) => {
    if (finalConfig.readonly) return false
    
    const oldItems = [...records.value]
    records.value.sort(sortFunction)
    updateSortOrders()
    
    // 计算变更
    const sortChanges: SortChange[] = []
    records.value.forEach((item, newIndex) => {
      const oldIndex = oldItems.findIndex(old => old.id === item.id)
      if (oldIndex >= 0 && oldIndex !== newIndex) {
        sortChanges.push({
          id: item.id,
          oldIndex,
          newIndex,
          item: { ...item }
        })
      }
    })
    
    changes.value.push(...sortChanges)
    addToHistory('manual', sortChanges)
    updateStats()
    
    return true
  }

  // 自动保存
  const scheduleAutoSave = () => {
    if (autoSaveTimer.value) {
      clearTimeout(autoSaveTimer.value)
    }
    
    autoSaveTimer.value = setTimeout(() => {
      saveSort()
    }, finalConfig.autoSaveDelay)
  }

  // 保存排序
  const saveSort = async (customSaveFunction?: (records: T[], changes: SortChange[]) => Promise<void>) => {
    if (changes.value.length === 0) {
      ElMessage.info('没有需要保存的变更')
      return false
    }
    
    try {
      isLoading.value = true
      
      if (customSaveFunction) {
        await customSaveFunction(records.value, changes.value)
      }
      
      // 更新原始数据
      originalItems.value = [...records.value]
      changes.value = []
      stats.lastSaveTime = new Date()
      
      ElMessage.success('排序保存成功')
      return true
      
    } catch (error) {
      console.error('保存排序失败:', error)
      ElMessage.error('保存排序失败，请重试')
      return false
    } finally {
      isLoading.value = false
    }
  }

  // 更新统计信息
  const updateStats = () => {
    stats.totalItems = records.value.length
    stats.changedItems = changes.value.length
  }

  // 初始化
  const initialize = (newItems: T[]) => {
    records.value = [...newItems]
    originalItems.value = [...newItems]
    changes.value = []
    history.value = []
    currentHistoryIndex.value = -1
    
    // 确保每个项目都有排序号
    records.value.forEach((item, index) => {
      if (item.sortOrder === undefined) {
        item.sortOrder = index + 1
      }
    })
    
    updateStats()
  }

  // 获取拖拽配置
  const getDraggableOptions = () => {
    return {
      animation: finalConfig.animation,
      group: finalConfig.allowCrossGroup ? finalConfig.groupName : { name: finalConfig.groupName, pull: false, put: false },
      disabled: finalConfig.readonly,
      ghostClass: 'ghost-item',
      chosenClass: 'chosen-item',
      dragClass: 'drag-item',
      onStart: onDragStart,
      onEnd: onDragEnd,
      onMove: onDragMove
    }
  }

  // 清理资源
  const cleanup = () => {
    if (autoSaveTimer.value) {
      clearTimeout(autoSaveTimer.value)
      autoSaveTimer.value = null
    }
  }

  // 导出功能
  const exportSort = () => {
    return {
      records: records.value,
      changes: changes.value,
      stats: { ...stats },
      timestamp: Date.now()
    }
  }

  // 导入功能
  const importSort = (data: ReturnType<typeof exportSort>) => {
    if (data.records) {
      initialize(data.records)
    }
  }

  return {
    // 状态
    records,
    originalItems,
    isDragging,
    draggedItem,
    changes,
    hasChanges,
    isLoading,
    stats,
    
    // 计算属性
    sortedItems,
    recordsWithIndex,
    canUndo,
    canRedo,
    
    // 方法
    moveItem,
    moveItems,
    moveToTop,
    moveToBottom,
    applySort,
    resetSort,
    saveSort,
    undo,
    redo,
    initialize,
    cleanup,
    exportSort,
    importSort,
    getDraggableOptions,
    
    // 事件处理
    onDragStart,
    onDragEnd,
    onDragMove
  }
}

// 预设排序函数
export const sortPresets = {
  // 按名称排序
  byName: <T extends { name: string }>(ascending = true) => 
    (a: T, b: T) => ascending ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
  
  // 按创建时间排序
  bycreated_at: <T extends { created_at: string | Date }>(ascending = true) => 
    (a: T, b: T) => {
      const dateA = new Date(a.created_at).getTime()
      const dateB = new Date(b.created_at).getTime()
      return ascending ? dateA - dateB : dateB - dateA
    },
  
  // 按优先级排序
  byPriority: <T extends { priority: number }>(ascending = true) => 
    (a: T, b: T) => ascending ? a.priority - b.priority : b.priority - a.priority,
  
  // 按状态排序
  byStatus: <T extends { status: string }>(statusOrder: string[], ascending = true) => 
    (a: T, b: T) => {
      const indexA = statusOrder.indexOf(a.status)
      const indexB = statusOrder.indexOf(b.status)
      return ascending ? indexA - indexB : indexB - indexA
    }
}

// 工具函数
export const sortUtils = {
  // 生成排序号
  generateSortOrder: (records: SortableItem[], startFrom = 1, step = 1) => {
    return records.map((item, index) => ({
      ...item,
      sortOrder: startFrom + (index * step)
    }))
  },
  
  // 验证排序完整性
  validateSort: (records: SortableItem[]) => {
    const sortOrders = records.map(item => item.sortOrder).filter(order => order !== undefined)
    const uniqueOrders = new Set(sortOrders)
    
    return {
      hasGaps: sortOrders.length !== records.length,
      hasDuplicates: uniqueOrders.size !== sortOrders.length,
      isSequential: sortOrders.every((order, index) => order === index + 1)
    }
  },
  
  // 修复排序
  fixSort: (records: SortableItem[]) => {
    return records.map((item, index) => ({
      ...item,
      sortOrder: index + 1
    }))
  }
}