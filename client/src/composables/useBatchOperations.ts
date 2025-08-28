import { ref, computed, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Permission } from '@/types/permission'
import { PermissionStatus } from '@/types/permission'
import { usePermissionCache } from './usePermissionCache'
import { useOptimizedRoleManagement } from './useOptimizedRoleManagement'

/**
 * 批量操作组合式API
 * 提供权限项的批量选择、操作和管理功能
 */
export function useBatchOperations() {
  const { clearCache, getCache, setCache } = usePermissionCache()

  // 响应式状态
  const selectedItems = ref<Permission[]>([])
  const operationHistory = ref<BatchOperationResult[]>([])
  const isLoading = ref(false)
  const currentOperation = ref<string | null>(null)

  // 批量操作配置
  const config = reactive<BatchOperationConfig>({
    maxBatchSize: 100,
    confirmThreshold: 10,
    autoSave: true,
    saveDelay: 1000,
    enableUndo: true,
    maxHistorySize: 50
  })

  // 批量操作统计
  const stats = reactive<BatchOperationStats>({
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    averageOperationTime: 0,
    lastOperationTime: null,
    operationsByType: {
      enable: 0,
      disable: 0,
      delete: 0,
      copy: 0,
      move: 0,
      edit: 0
    }
  })

  // 计算属性
  const selectedCount = computed(() => selectedItems.value.length)
  const hasSelection = computed(() => selectedCount.value > 0)
  const canBatchOperate = computed(() => {
    return hasSelection.value && selectedCount.value <= config.maxBatchSize
  })
  const needsConfirmation = computed(() => {
    return selectedCount.value >= config.confirmThreshold
  })

  // 选择管理
  const selectItems = (records: Permission[]) => {
    selectedItems.value = [...records]
  }

  const selectAll = (records: Permission[]) => {
    selectedItems.value = [...records]
  }

  const clearSelection = () => {
    selectedItems.value = []
  }

  const toggleSelection = (item: Permission) => {
    const index = selectedItems.value.findIndex(selected => selected.id === item.id)
    if (index > -1) {
      selectedItems.value.splice(index, 1)
    } else {
      selectedItems.value.push(item)
    }
  }

  const isSelected = (item: Permission): boolean => {
    return selectedItems.value.some(selected => selected.id === item.id)
  }

  // 批量操作核心方法
  const executeBatchOperation = async <T>(
    operationType: string,
    operation: () => Promise<T>,
    options: {
      confirmMessage?: string
      successMessage?: string
      errorMessage?: string
      skipConfirmation?: boolean
    } = {}
  ): Promise<BatchOperationResult<T>> => {
    if (!canBatchOperate.value) {
      throw new Error(`批量操作失败：选择项数量超出限制 (${config.maxBatchSize})`)
    }

    const startTime = Date.now()
    const operationId = `${operationType}_${startTime}`
    
    try {
      // 确认操作
      if (!options.skipConfirmation && needsConfirmation.value && options.confirmMessage) {
        await ElMessageBox.confirm(
          options.confirmMessage,
          '确认批量操作',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
      }

      isLoading.value = true
      currentOperation.value = operationType

      // 执行操作
      const result = await operation()
      const endTime = Date.now()
      const duration = endTime - startTime

      // 更新统计
      updateStats(operationType, true, duration)

      // 记录操作历史
      const operationResult: BatchOperationResult<T> = {
        id: operationId,
        type: operationType,
        itemCount: selectedCount.value,
        success: true,
        result,
        duration,
        timestamp: new Date(),
        records: [...selectedItems.value]
      }

      addToHistory(operationResult)

      // 清理缓存
      const { invalidateCache } = useOptimizedRoleManagement()
      await invalidateCache()

      // 显示成功消息
      if (options.successMessage) {
        ElMessage.success(options.successMessage)
      }

      return operationResult

    } catch (error) {
      const endTime = Date.now()
      const duration = endTime - startTime

      // 更新统计
      updateStats(operationType, false, duration)

      // 记录失败的操作
      const operationResult: BatchOperationResult<T> = {
        id: operationId,
        type: operationType,
        itemCount: selectedCount.value,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        duration,
        timestamp: new Date(),
        records: [...selectedItems.value]
      }

      addToHistory(operationResult)

      // 显示错误消息
      if (error !== 'cancel') {
        const errorMessage = options.errorMessage || `批量${operationType}操作失败`
        ElMessage.error(errorMessage)
      }

      throw error

    } finally {
      isLoading.value = false
      currentOperation.value = null
    }
  }

  // 批量启用
  const batchEnable = async (apiCall: (ids: string[]) => Promise<void>) => {
    return await executeBatchOperation(
      'enable',
      async () => {
        const ids = selectedItems.value.map(item => item.id)
        await apiCall(ids)
        
        // 更新本地状态
        selectedItems.value.forEach(item => {
          item.status = PermissionStatus.ACTIVE
        })
        
        return { updatedItems: selectedItems.value }
      },
      {
        confirmMessage: `确定要启用选中的 ${selectedCount.value} 个权限吗？`,
        successMessage: `已启用 ${selectedCount.value} 个权限`,
        errorMessage: '批量启用失败'
      }
    )
  }

  // 批量禁用
  const batchDisable = async (apiCall: (ids: string[]) => Promise<void>) => {
    return await executeBatchOperation(
      'disable',
      async () => {
        const ids = selectedItems.value.map(item => item.id)
        await apiCall(ids)
        
        // 更新本地状态
        selectedItems.value.forEach(item => {
          item.status = PermissionStatus.INACTIVE
        })
        
        return { updatedItems: selectedItems.value }
      },
      {
        confirmMessage: `确定要禁用选中的 ${selectedCount.value} 个权限吗？`,
        successMessage: `已禁用 ${selectedCount.value} 个权限`,
        errorMessage: '批量禁用失败'
      }
    )
  }

  // 批量删除
  const batchDelete = async (apiCall: (ids: string[]) => Promise<void>) => {
    // 检查系统权限
    const systemItems = selectedItems.value.filter(item => item.is_system)
    if (systemItems.length > 0) {
      throw new Error('选中的权限包含系统权限，无法删除')
    }

    return await executeBatchOperation(
      'delete',
      async () => {
        const ids = selectedItems.value.map(item => item.id)
        await apiCall(ids)
        
        return { deletedItems: selectedItems.value }
      },
      {
        confirmMessage: `确定要删除选中的 ${selectedCount.value} 个权限吗？此操作不可撤销。`,
        successMessage: `已删除 ${selectedCount.value} 个权限`,
        errorMessage: '批量删除失败'
      }
    )
  }

  // 批量复制
  const batchCopy = async (
    apiCall: (records: Permission[], copyConfig: any) => Promise<Permission[]>,
    copyConfig: any
  ) => {
    return await executeBatchOperation(
      'copy',
      async () => {
        const newItems = await apiCall(selectedItems.value, copyConfig)
        return { copiedItems: newItems }
      },
      {
        confirmMessage: `确定要复制选中的 ${selectedCount.value} 个权限吗？`,
        successMessage: `已复制 ${selectedCount.value} 个权限`,
        errorMessage: '批量复制失败'
      }
    )
  }

  // 批量编辑
  const batchEdit = async (
    apiCall: (ids: string[], updated_ata: any) => Promise<void>,
    updated_ata: any
  ) => {
    return await executeBatchOperation(
      'edit',
      async () => {
        const ids = selectedItems.value.map(item => item.id)
        await apiCall(ids, updated_ata)
        
        // 更新本地状态
        selectedItems.value.forEach(item => {
          Object.assign(item, updated_ata)
        })
        
        return { updatedItems: selectedItems.value }
      },
      {
        confirmMessage: `确定要编辑选中的 ${selectedCount.value} 个权限吗？`,
        successMessage: `已更新 ${selectedCount.value} 个权限`,
        errorMessage: '批量编辑失败'
      }
    )
  }

  // 批量移动
  const batchMove = async (
    apiCall: (ids: string[], targetCategory: string) => Promise<void>,
    targetCategory: string
  ) => {
    return await executeBatchOperation(
      'move',
      async () => {
        const ids = selectedItems.value.map(item => item.id)
        await apiCall(ids, targetCategory)
        
        // 更新本地状态
        selectedItems.value.forEach(item => {
          // Note: Permission接口中没有category属性，这里可能需要根据实际需求调整
          // item.category = targetCategory
        })
        
        return { movedItems: selectedItems.value }
      },
      {
        confirmMessage: `确定要移动选中的 ${selectedCount.value} 个权限吗？`,
        successMessage: `已移动 ${selectedCount.value} 个权限`,
        errorMessage: '批量移动失败'
      }
    )
  }

  // 批量导出
  const batchExport = async (format: 'csv' | 'excel' | 'json' = 'csv') => {
    if (!hasSelection.value) {
      ElMessage.warning('请先选择要导出的权限')
      return
    }

    try {
      const data = selectedItems.value.map(item => ({
        名称: item.name,
        代码: item.code,
        类型: getPermissionTypeLabel(item.type),
        模块: item.module,
        状态: item.status === 'active' ? '启用' : '禁用',
        描述: item.description || '',
        创建时间: formatDate(item.created_at),
        更新时间: formatDate(item.updated_at)
      }))

      let content: string
      let filename: string
      let mimeType: string

      switch (format) {
        case 'csv':
          content = convertToCSV(data)
          filename = `权限数据_${new Date().toISOString().slice(0, 10)}.csv`
          mimeType = 'text/csv;charset=utf-8;'
          break
        case 'json':
          content = JSON.stringify(data, null, 2)
          filename = `权限数据_${new Date().toISOString().slice(0, 10)}.json`
          mimeType = 'application/json;charset=utf-8;'
          break
        default:
          throw new Error(`不支持的导出格式: ${format}`)
      }

      downloadFile(content, filename, mimeType)
      
      ElMessage.success(`已导出 ${selectedCount.value} 个权限`)
      
      // 更新统计
      updateStats('export', true, 0)
      
    } catch (error) {
      ElMessage.error('导出失败')
      updateStats('export', false, 0)
    }
  }

  // 撤销操作
  const undoLastOperation = async () => {
    if (!config.enableUndo || operationHistory.value.length === 0) {
      ElMessage.warning('没有可撤销的操作')
      return
    }

    const lastOperation = operationHistory.value[operationHistory.value.length - 1]
    
    try {
      // 根据操作类型执行撤销逻辑
      switch (lastOperation.type) {
        case 'enable':
          // 撤销启用 = 禁用
          if (lastOperation.records) {
            selectedItems.value = lastOperation.records
            // 这里需要调用相应的API来撤销操作
            ElMessage.info('撤销启用操作功能需要后端支持')
          }
          break
        case 'disable':
          // 撤销禁用 = 启用
          if (lastOperation.records) {
            selectedItems.value = lastOperation.records
            ElMessage.info('撤销禁用操作功能需要后端支持')
          }
          break
        case 'delete':
          ElMessage.warning('删除操作无法撤销')
          break
        default:
          ElMessage.info('该操作类型暂不支持撤销')
      }
    } catch (error) {
      ElMessage.error('撤销操作失败')
    }
  }

  // 工具方法
  const updateStats = (operationType: string, success: boolean, duration: number) => {
    stats.totalOperations++
    if (success) {
      stats.successfulOperations++
    } else {
      stats.failedOperations++
    }
    
    // 更新平均操作时间
    stats.averageOperationTime = 
      (stats.averageOperationTime * (stats.totalOperations - 1) + duration) / stats.totalOperations
    
    stats.lastOperationTime = new Date()
    
    // 更新操作类型统计
    if (operationType in stats.operationsByType) {
      stats.operationsByType[operationType as keyof typeof stats.operationsByType]++
    }
  }

  const addToHistory = (operation: BatchOperationResult) => {
    operationHistory.value.push(operation)
    
    // 限制历史记录大小
    if (operationHistory.value.length > config.maxHistorySize) {
      operationHistory.value.shift()
    }
  }

  const convertToCSV = (data: any[]): string => {
    if (data.length === 0) return ''
    
    const headers = Object.keys(data[0])
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => `"${String(row[header] || '').replace(/"/g, '""')}"`).join(',')
      )
    ].join('\n')
    
    return csvContent
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    URL.revokeObjectURL(url)
  }

  const getPermissionTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      page: '页面',
      action: '操作',
      data: '数据',
      system: '系统',
      user: '用户',
      document: '文档'
    }
    return labels[type] || '未知'
  }

  const getCategoryLabel = (category: string): string => {
    const labels: Record<string, string> = {
      user: '用户管理',
      role: '角色管理',
      permission: '权限管理',
      project: '项目管理',
      task: '任务管理',
      document: '文档管理',
      system: '系统设置'
    }
    return labels[category] || '其他'
  }

  const formatDate = (date: string | Date | null): string => {
    if (!date) return ''
    return new Date(date).toLocaleString('zh-CN')
  }

  // 清理方法
  const clearHistory = () => {
    operationHistory.value = []
  }

  const resetStats = () => {
    Object.assign(stats, {
      totalOperations: 0,
      successfulOperations: 0,
      failedOperations: 0,
      averageOperationTime: 0,
      lastOperationTime: null,
      operationsByType: {
        enable: 0,
        disable: 0,
        delete: 0,
        copy: 0,
        move: 0,
        edit: 0
      }
    })
  }

  // 配置更新
  const updateConfig = (newConfig: Partial<BatchOperationConfig>) => {
    Object.assign(config, newConfig)
  }

  return {
    // 状态
    selectedItems,
    selectedCount,
    hasSelection,
    canBatchOperate,
    needsConfirmation,
    isLoading,
    currentOperation,
    operationHistory,
    stats,
    config,

    // 选择管理
    selectItems,
    selectAll,
    clearSelection,
    toggleSelection,
    isSelected,

    // 批量操作
    executeBatchOperation,
    batchEnable,
    batchDisable,
    batchDelete,
    batchCopy,
    batchEdit,
    batchMove,
    batchExport,
    undoLastOperation,

    // 工具方法
    clearHistory,
    resetStats,
    updateConfig
  }
}

// 类型定义
export interface BatchOperationConfig {
  maxBatchSize: number
  confirmThreshold: number
  autoSave: boolean
  saveDelay: number
  enableUndo: boolean
  maxHistorySize: number
}

export interface BatchOperationResult<T = any> {
  id: string
  type: string
  itemCount: number
  success: boolean
  result?: T
  error?: string
  duration: number
  timestamp: Date
  records?: Permission[]
}

export interface BatchOperationStats {
  totalOperations: number
  successfulOperations: number
  failedOperations: number
  averageOperationTime: number
  lastOperationTime: Date | null
  operationsByType: {
    enable: number
    disable: number
    delete: number
    copy: number
    move: number
    edit: number
    [key: string]: number
  }
}