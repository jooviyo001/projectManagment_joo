<template>
  <div class="draggable-permission-list">
    <div class="list-header">
      <h3>鏉冮檺鎺掑簭绠＄悊</h3>
      <div class="header-actions">
        <el-button 
          type="primary" 
          size="small" 
          @click="saveOrder"
          :loading="saving"
          :disabled="!hasChanges"
        >
          淇濆瓨鎺掑簭
        </el-button>
        <el-button 
          size="small" 
          @click="resetOrder"
          :disabled="!hasChanges"
        >
          閲嶇疆
        </el-button>
      </div>
    </div>

    <div class="sort-tips">
      <el-alert
        title="鎷栨嫿鎻愮ず"
        type="info"
        :closable="false"
        show-icon
      >
        <template #default>
          鎷栨嫿鏉冮檺椤瑰彲浠ヨ皟鏁存樉绀洪『搴忥紝鎺掑簭灏嗗奖鍝嶆潈闄愬湪鐣岄潰涓殑灞曠ず椤哄簭
        </template>
      </el-alert>
    </div>

    <div class="permission-categories">
      <div 
        v-for="category in categories" 
        :key="category.key"
        class="category-section"
      >
        <div class="category-header">
          <el-icon class="category-icon">
            <component :is="category.icon" />
          </el-icon>
          <span class="category-title">{{ category.label }}</span>
          <el-tag size="small" type="info">{{ category.permissions.length }}椤?/el-tag>
        </div>

        <draggable
          v-model="category.permissions"
          :group="{ name: 'permissions', pull: true, put: true }"
          :animation="200"
          :ghost-class="'ghost-item'"
          :chosen-class="'chosen-item'"
          :drag-class="'drag-item'"
          @start="onDragStart"
          @end="onDragEnd"
          @change="onOrderChange"
          item-key="id"
          class="permission-list"
        >
          <template #item="{ element: permission, index }">
            <div class="permission-item" :class="{ 'dragging': isDragging }">
              <div class="drag-handle">
                <el-icon>
                  <Rank />
                </el-icon>
              </div>
              
              <div class="permission-info">
                <div class="permission-main">
                  <span class="permission-name">{{ permission.name }}</span>
                  <el-tag 
                    :type="getPermissionTypeTag(permission.type)"
                    size="small"
                  >
                    {{ getPermissionTypeLabel(permission.type) }}
                  </el-tag>
                </div>
                
                <div class="permission-details">
                  <span class="permission-code">{{ permission.code }}</span>
                  <span class="permission-description">{{ permission.description }}</span>
                </div>
              </div>

              <div class="permission-actions">
                <div class="sort-info">
                  <span class="sort-index">{{ index + 1 }}</span>
                </div>
                
                <el-switch
                  v-model="permission.enabled"
                  size="small"
                  @change="onPermissionToggle(permission)"
                />
              </div>
            </div>
          </template>
        </draggable>

        <div v-if="category.permissions.length === 0" class="empty-category">
          <el-empty 
            description="璇ュ垎绫讳笅鏆傛棤鏉冮檺椤?
            :image-size="60"
          />
        </div>
      </div>
    </div>

    <!-- 鎺掑簭鍙樻洿棰勮 -->
    <el-drawer
      v-model="showPreview"
      title="鎺掑簭鍙樻洿棰勮"
      size="400px"
      direction="rtl"
    >
      <div class="preview-content">
        <div class="preview-section">
          <h4>鍙樻洿缁熻</h4>
          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-label">鎬绘潈闄愭暟</span>
              <span class="stat-value">{{ totalPermissions }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">鍙樻洿椤规暟</span>
              <span class="stat-value">{{ changedCount }}</span>
            </div>
          </div>
        </div>

        <div class="preview-section">
          <h4>鍙樻洿璇︽儏</h4>
          <div class="change-list">
            <div 
              v-for="change in orderChanges"
              :key="change.id"
              class="change-item"
            >
              <div class="change-info">
                <span class="permission-name">{{ change.name }}</span>
                <div class="position-change">
                  <span class="old-position">{{ change.oldIndex + 1 }}</span>
                  <el-icon><Right /></el-icon>
                  <span class="new-position">{{ change.newIndex + 1 }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="drawer-footer">
          <el-button @click="showPreview = false">鍙栨秷</el-button>
          <el-button 
            type="primary" 
            @click="confirmSave"
            :loading="saving"
          >
            纭淇濆瓨
          </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Rank, 
  Right, 
  Lock, 
  View, 
  Edit, 
  Delete, 
  Setting,
  Document,
  User,
  DataAnalysis
} from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import { usePermissionCache } from '@/composables/usePermissionCache'

// Props
const props = defineProps({
  permissions: {
    type: Array,
    default: () => []
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits([
  'update:permissions',
  'order-changed',
  'permission-toggled'
])

// Composables
const { cachePermissionOrder, getCachedPermissionOrder } = usePermissionCache()

// Reactive data
const isDragging = ref(false)
const saving = ref(false)
const showPreview = ref(false)
const originalOrder = ref([])
const orderChanges = ref([])

// 鏉冮檺鍒嗙被閰嶇疆
const categoryConfig = {
  page: { label: '椤甸潰鏉冮檺', icon: 'View', color: '#409EFF' },
  action: { label: '鎿嶄綔鏉冮檺', icon: 'Edit', color: '#67C23A' },
  data: { label: '鏁版嵁鏉冮檺', icon: 'DataAnalysis', color: '#E6A23C' },
  system: { label: '绯荤粺鏉冮檺', icon: 'Setting', color: '#F56C6C' },
  user: { label: '鐢ㄦ埛鏉冮檺', icon: 'User', color: '#909399' },
  document: { label: '鏂囨。鏉冮檺', icon: 'Document', color: '#606266' }
}

// 璁＄畻灞炴€?
const categories = computed(() => {
  const categoryMap = new Map()
  
  // 鍒濆鍖栧垎绫?
  Object.keys(categoryConfig).forEach(key => {
    categoryMap.set(key, {
      key,
      ...categoryConfig[key],
      permissions: []
    })
  })
  
  // 鍒嗛厤鏉冮檺鍒板搴斿垎绫?
  props.permissions.forEach(permission => {
    const category = permission.category || 'system'
    if (categoryMap.has(category)) {
      categoryMap.get(category).permissions.push({ ...permission })
    }
  })
  
  return Array.from(categoryMap.values()).filter(cat => cat.permissions.length > 0)
})

const totalPermissions = computed(() => {
  return categories.value.reduce((total, cat) => total + cat.permissions.length, 0)
})

const hasChanges = computed(() => {
  return orderChanges.value.length > 0
})

const changedCount = computed(() => {
  return orderChanges.value.length
})

// 鏂规硶
const getPermissionTypeLabel = (type) => {
  const labels = {
    page: '椤甸潰',
    action: '鎿嶄綔', 
    data: '鏁版嵁',
    system: '绯荤粺',
    user: '鐢ㄦ埛',
    document: '鏂囨。'
  }
  return labels[type] || '鏈煡'
}

const getPermissionTypeTag = (type) => {
  const tags = {
    page: 'primary',
    action: 'success',
    data: 'warning', 
    system: 'danger',
    user: 'info',
    document: ''
  }
  return tags[type] || ''
}

const onDragStart = () => {
  isDragging.value = true
}

const onDragEnd = () => {
  isDragging.value = false
}

const onOrderChange = (evt) => {
  if (evt.moved) {
    calculateOrderChanges()
  }
}

const calculateOrderChanges = () => {
  const changes = []
  const currentOrder = getCurrentOrder()
  
  currentOrder.forEach((permission, newIndex) => {
    const oldIndex = originalOrder.value.findIndex(p => p.id === permission.id)
    if (oldIndex !== -1 && oldIndex !== newIndex) {
      changes.push({
        id: permission.id,
        name: permission.name,
        oldIndex,
        newIndex
      })
    }
  })
  
  orderChanges.value = changes
}

const getCurrentOrder = () => {
  const allPermissions = []
  categories.value.forEach(category => {
    allPermissions.push(...category.permissions)
  })
  return allPermissions
}

const saveOrder = async () => {
  if (orderChanges.value.length === 0) {
    ElMessage.info('娌℃湁妫€娴嬪埌鎺掑簭鍙樻洿')
    return
  }
  
  showPreview.value = true
}

const confirmSave = async () => {
  try {
    saving.value = true
    
    const currentOrder = getCurrentOrder()
    const orderData = currentOrder.map((permission, index) => ({
      id: permission.id,
      sortOrder: index + 1
    }))
    
    // 缂撳瓨鏂扮殑鎺掑簭
    await cachePermissionOrder(orderData)
    
    // 瑙﹀彂浜嬩欢
    emit('order-changed', {
      permissions: currentOrder,
      changes: orderChanges.value
    })
    
    // 鏇存柊鍘熷椤哄簭
    originalOrder.value = [...currentOrder]
    orderChanges.value = []
    
    ElMessage.success('鏉冮檺鎺掑簭淇濆瓨鎴愬姛')
    showPreview.value = false
    
  } catch (error) {
    console.error('淇濆瓨鎺掑簭澶辫触:', error)
    ElMessage.error('淇濆瓨鎺掑簭澶辫触锛岃閲嶈瘯')
  } finally {
    saving.value = false
  }
}

const resetOrder = async () => {
  try {
    await ElMessageBox.confirm(
      '纭畾瑕侀噸缃潈闄愭帓搴忓悧锛熻繖灏嗘仮澶嶅埌鍘熷椤哄簭銆?,
      '纭閲嶇疆',
      {
        confirmButtonText: '纭畾',
        cancelButtonText: '鍙栨秷',
        type: 'warning'
      }
    )
    
    // 閲嶇疆鍒板師濮嬮『搴?
    restoreOriginalOrder()
    orderChanges.value = []
    
    ElMessage.success('鏉冮檺鎺掑簭宸查噸缃?)
    
  } catch {
    // 鐢ㄦ埛鍙栨秷
  }
}

const restoreOriginalOrder = () => {
  // 閲嶆柊鍒嗛厤鏉冮檺鍒板垎绫?
  const categoryMap = new Map()
  Object.keys(categoryConfig).forEach(key => {
    categoryMap.set(key, [])
  })
  
  originalOrder.value.forEach(permission => {
    const category = permission.category || 'system'
    if (categoryMap.has(category)) {
      categoryMap.get(category).push({ ...permission })
    }
  })
  
  // 鏇存柊鍒嗙被鏁版嵁
  categories.value.forEach(category => {
    category.permissions = categoryMap.get(category.key) || []
  })
}

const onPermissionToggle = (permission) => {
  emit('permission-toggled', permission)
}

// 鍒濆鍖?
const initializeOrder = async () => {
  try {
    // 灏濊瘯浠庣紦瀛樺姞杞芥帓搴?
    const cachedOrder = await getCachedPermissionOrder()
    
    if (cachedOrder && cachedOrder.length > 0) {
      // 搴旂敤缂撳瓨鐨勬帓搴?
      applyCachedOrder(cachedOrder)
    }
    
    // 淇濆瓨褰撳墠椤哄簭浣滀负鍘熷椤哄簭
    originalOrder.value = [...getCurrentOrder()]
    
  } catch (error) {
    console.error('鍒濆鍖栨潈闄愭帓搴忓け璐?', error)
    originalOrder.value = [...getCurrentOrder()]
  }
}

const applyCachedOrder = (cachedOrder) => {
  // 鏍规嵁缂撳瓨鐨勬帓搴忛噸鏂版帓鍒楁潈闄?
  const orderMap = new Map(cachedOrder.map(item => [item.id, item.sortOrder]))
  
  categories.value.forEach(category => {
    category.permissions.sort((a, b) => {
      const orderA = orderMap.get(a.id) || 999
      const orderB = orderMap.get(b.id) || 999
      return orderA - orderB
    })
  })
}

// 鐢熷懡鍛ㄦ湡
onMounted(() => {
  initializeOrder()
})

// 鐩戝惉鏉冮檺鍙樺寲
watch(
  () => props.permissions,
  (newPermissions) => {
    if (newPermissions && newPermissions.length > 0) {
      initializeOrder()
    }
  },
  { deep: true }
)
</script>

<style scoped>
.draggable-permission-list {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100vh;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 4px;
}

.list-header h3 {
  margin: 0;
  color: #303133;
  font-size: 18px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.sort-tips {
  margin-bottom: 24px;
}

.permission-categories {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.category-section {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: #fafbfc;
  border-bottom: 1px solid #e4e7ed;
}

.category-icon {
  font-size: 18px;
  color: #409eff;
}

.category-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  flex: 1;
}

.permission-list {
  min-height: 60px;
  padding: 12px;
}

.permission-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  margin-bottom: 8px;
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  cursor: move;
  transition: all 0.3s ease;
}

.permission-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.permission-item.dragging {
  opacity: 0.8;
  transform: rotate(2deg);
}

.drag-handle {
  color: #909399;
  cursor: grab;
  padding: 4px;
}

.drag-handle:active {
  cursor: grabbing;
}

.permission-info {
  flex: 1;
  min-width: 0;
}

.permission-main {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.permission-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.permission-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.permission-code {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}

.permission-description {
  font-size: 12px;
  color: #606266;
  line-height: 1.4;
}

.permission-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.sort-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.sort-index {
  font-size: 12px;
  color: #909399;
  background: #f0f2f5;
  padding: 2px 6px;
  border-radius: 4px;
  min-width: 20px;
  text-align: center;
}

.empty-category {
  padding: 40px 20px;
}

/* 鎷栨嫿鏍峰紡 */
.ghost-item {
  opacity: 0.5;
  background: #f0f9ff;
  border: 2px dashed #409eff;
}

.chosen-item {
  background: #f0f9ff;
  border-color: #409eff;
}

.drag-item {
  transform: rotate(5deg);
  opacity: 0.8;
}

/* 棰勮鎶藉眽鏍峰紡 */
.preview-content {
  padding: 20px 0;
}

.preview-section {
  margin-bottom: 24px;
}

.preview-section h4 {
  margin: 0 0 16px 0;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.change-list {
  max-height: 300px;
  overflow-y: auto;
}

.change-item {
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  margin-bottom: 8px;
}

.change-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.permission-name {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.position-change {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #606266;
}

.old-position {
  background: #f56c6c;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
}

.new-position {
  background: #67c23a;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 0;
}

/* 鍝嶅簲寮忚璁?*/
@media (max-width: 768px) {
  .draggable-permission-list {
    padding: 12px;
  }
  
  .list-header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .header-actions {
    justify-content: center;
  }
  
  .permission-item {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .permission-actions {
    justify-content: space-between;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
