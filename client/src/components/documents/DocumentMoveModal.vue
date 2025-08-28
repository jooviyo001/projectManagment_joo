<template>
  <div class="modal-overlay" v-if="visible" @click="handleOverlayClick">
    <div class="modal-container" @click.stop>
      <div class="modal-header">
        <h3 class="modal-title">
          <i class="fas fa-arrows-alt"></i>
          {{ isMove ? '移动文档' : '复制文档' }}
        </h3>
        <button class="close-btn" @click="$emit('close')">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="modal-body">
        <!-- 选中的文档信息 -->
        <div class="selected-documents">
          <h4>{{ isMove ? '要移动的文档' : '要复制的文档' }}：</h4>
          <div class="document-list">
            <div 
              v-for="doc in selectedDocuments" 
              :key="doc.id" 
              class="document-item"
            >
              <i :class="getDocumentIcon(doc)"></i>
              <span class="document-name">{{ doc.name }}</span>
              <span class="document-type">{{ doc.type === 'folder' ? '文件夹' : '文档' }}</span>
            </div>
          </div>
        </div>

        <!-- 目标文件夹选择 -->
        <div class="target-selection">
          <h4>选择目标位置：</h4>
          
          <!-- 当前路径显示 -->
          <div class="current-path">
            <div class="breadcrumb">
              <button 
                class="breadcrumb-item" 
                @click="navigateToFolder(null)"
                :class="{ active: currentFolderId === null }"
              >
                <i class="fas fa-home"></i>
                根目录
              </button>
              <template v-for="(folder, index) in currentPath" :key="folder.id">
                <i class="fas fa-chevron-right breadcrumb-separator"></i>
                <button 
                  class="breadcrumb-item"
                  @click="navigateToFolder(folder.id)"
                  :class="{ active: currentFolderId === folder.id }"
                >
                  {{ folder.name }}
                </button>
              </template>
            </div>
          </div>

          <!-- 文件夹列表 -->
          <div class="folder-list">
            <div v-if="loading" class="loading">
              <i class="fas fa-spinner fa-spin"></i>
              加载中...
            </div>
            
            <div v-else-if="availableFolders.length === 0" class="empty-state">
              <i class="fas fa-folder-open"></i>
              <p>当前位置没有文件夹</p>
            </div>
            
            <div v-else>
              <div 
                v-for="folder in availableFolders" 
                :key="folder.id"
                class="folder-item"
                @click="navigateToFolder(folder.id)"
                @dblclick="selectTargetFolder(folder.id)"
                :class="{ 
                  selected: targetFolderId === folder.id,
                  disabled: isDocumentInPath(folder.id)
                }"
              >
                <i class="fas fa-folder"></i>
                <span class="folder-name">{{ folder.name }}</span>
                <span class="folder-info">
                  {{ formatDate(folder.updated_at) }}
                </span>
                <div class="folder-actions">
                  <button 
                    class="action-btn select-btn"
                    @click.stop="selectTargetFolder(folder.id)"
                    :disabled="isDocumentInPath(folder.id)"
                    :title="isDocumentInPath(folder.id) ? '不能移动到子文件夹' : '选择此文件夹'"
                  >
                    <i class="fas fa-check"></i>
                  </button>
                  <button 
                    class="action-btn enter-btn"
                    @click.stop="navigateToFolder(folder.id)"
                    title="进入文件夹"
                  >
                    <i class="fas fa-arrow-right"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 当前选择显示 -->
        <div class="current-selection">
          <div class="selection-info">
            <i class="fas fa-info-circle"></i>
            <span v-if="targetFolderId">
              将{{ isMove ? '移动' : '复制' }}到：{{ getTargetFolderName() }}
            </span>
            <span v-else-if="currentFolderId === null">
              将{{ isMove ? '移动' : '复制' }}到：根目录
            </span>
            <span v-else>
              请选择目标文件夹
            </span>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" @click="$emit('close')">
          取消
        </button>
        <button 
          class="btn btn-primary"
          @click="handleConfirm"
          :disabled="!canConfirm || processing"
        >
          <i v-if="processing" class="fas fa-spinner fa-spin"></i>
          <i v-else :class="isMove ? 'fas fa-arrows-alt' : 'fas fa-copy'"></i>
          {{ processing ? '处理中...' : (isMove ? '移动' : '复制') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { documentsApi, type Document } from '@/api/documents';
import { documentUtils } from '@/api/documents';

interface Props {
  visible: boolean;
  selectedDocuments: Document[];
  isMove?: boolean;
  currentParentId?: string;
}

interface Emits {
  (e: 'close'): void;
  (e: 'confirm', data: { targetFolderId: string | null; isMove: boolean }): void;
}

const props = withDefaults(defineProps<Props>(), {
  isMove: true,
  currentParentId: undefined
});

const emit = defineEmits<Emits>();

// 响应式数据
const loading = ref(false);
const processing = ref(false);
const currentFolderId = ref<string | null>(props.currentParentId || null);
const targetFolderId = ref<string | null>(null);
const availableFolders = ref<Document[]>([]);
const currentPath = ref<Document[]>([]);

// 计算属性
const canConfirm = computed(() => {
  // 如果选择了目标文件夹，或者当前在根目录且没有选择目标（表示移动到根目录）
  return targetFolderId.value !== null || currentFolderId.value === null;
});

// 方法
const getDocumentIcon = (doc: Document): string => {
  if (doc.type === 'folder') {
    return 'fas fa-folder text-blue-500';
  }
  return `fas fa-${documentUtils.getFileTypeIcon(doc.name)} text-gray-500`;
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('zh-CN');
};

const getTargetFolderName = (): string => {
  if (!targetFolderId.value) return '';
  const folder = availableFolders.value.find(f => f.id === targetFolderId.value);
  return folder?.name || '';
};

// 检查文档是否在路径中（防止移动到子文件夹）
const isDocumentInPath = (folderId: string): boolean => {
  if (!props.isMove) return false; // 复制操作不受此限制
  
  // 检查是否试图移动到自己或子文件夹
  return props.selectedDocuments.some(doc => {
    if (doc.type !== 'folder') return false;
    return doc.id === folderId || isChildFolder(doc.id, folderId);
  });
};

// 检查是否为子文件夹（简化版本，实际应该递归检查）
const isChildFolder = (parentId: string, childId: string): boolean => {
  // 这里应该实现递归检查逻辑
  // 暂时简化处理
  return false;
};

// 导航到文件夹
const navigateToFolder = async (folderId: string | null) => {
  currentFolderId.value = folderId;
  targetFolderId.value = null; // 重置选择
  await loadFolders();
  await loadPath();
};

// 选择目标文件夹
const selectTargetFolder = (folderId: string) => {
  if (isDocumentInPath(folderId)) return;
  targetFolderId.value = folderId;
};

// 加载文件夹列表
const loadFolders = async () => {
  try {
    loading.value = true;
    const response = await documentsApi.getDocuments({
      parentId: currentFolderId.value || undefined,
      limit: 100 // 加载更多文件夹
    });
    
    // 只显示文件夹
    availableFolders.value = response.documents.filter(doc => doc.type === 'folder');
  } catch (error) {
    console.error('加载文件夹失败:', error);
    availableFolders.value = [];
  } finally {
    loading.value = false;
  }
};

// 加载当前路径
const loadPath = async () => {
  if (!currentFolderId.value) {
    currentPath.value = [];
    return;
  }
  
  try {
    // 这里应该调用获取路径的API
    // 暂时简化处理
    currentPath.value = [];
  } catch (error) {
    console.error('加载路径失败:', error);
    currentPath.value = [];
  }
};

// 处理确认操作
const handleConfirm = () => {
  const finalTargetId = targetFolderId.value || (currentFolderId.value === null ? null : currentFolderId.value);
  
  emit('confirm', {
    targetFolderId: finalTargetId,
    isMove: props.isMove
  });
};

// 处理遮罩点击
const handleOverlayClick = () => {
  emit('close');
};

// 监听visible变化
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    currentFolderId.value = props.currentParentId || null;
    targetFolderId.value = null;
    loadFolders();
    loadPath();
  }
});

// 组件挂载时加载数据
onMounted(() => {
  if (props.visible) {
    loadFolders();
    loadPath();
  }
});
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-title {
  font-size: 18px;
  font-weight: 600;
  color: #111827;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.close-btn {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f3f4f6;
  color: #374151;
}

.modal-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.selected-documents {
  margin-bottom: 24px;
}

.selected-documents h4 {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 12px 0;
}

.document-list {
  background: #f9fafb;
  border-radius: 8px;
  padding: 12px;
  max-height: 120px;
  overflow-y: auto;
}

.document-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #e5e7eb;
}

.document-item:last-child {
  border-bottom: none;
}

.document-name {
  flex: 1;
  font-size: 14px;
  color: #111827;
}

.document-type {
  font-size: 12px;
  color: #6b7280;
  background: #e5e7eb;
  padding: 2px 6px;
  border-radius: 4px;
}

.target-selection h4 {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 12px 0;
}

.current-path {
  margin-bottom: 16px;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.breadcrumb-item {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 4px;
}

.breadcrumb-item:hover {
  background: #f3f4f6;
  color: #374151;
}

.breadcrumb-item.active {
  background: #dbeafe;
  color: #1d4ed8;
}

.breadcrumb-separator {
  color: #d1d5db;
  font-size: 12px;
}

.folder-list {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  max-height: 300px;
  overflow-y: auto;
}

.loading, .empty-state {
  padding: 40px;
  text-align: center;
  color: #6b7280;
}

.empty-state i {
  font-size: 32px;
  margin-bottom: 8px;
  display: block;
}

.folder-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #f3f4f6;
  cursor: pointer;
  transition: all 0.2s;
}

.folder-item:last-child {
  border-bottom: none;
}

.folder-item:hover {
  background: #f9fafb;
}

.folder-item.selected {
  background: #dbeafe;
  border-color: #3b82f6;
}

.folder-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.folder-item.disabled:hover {
  background: transparent;
}

.folder-name {
  flex: 1;
  font-size: 14px;
  color: #111827;
}

.folder-info {
  font-size: 12px;
  color: #6b7280;
}

.folder-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.folder-item:hover .folder-actions {
  opacity: 1;
}

.action-btn {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 4px;
  font-size: 12px;
  transition: all 0.2s;
}

.action-btn:hover:not(:disabled) {
  background: #e5e7eb;
  color: #374151;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.select-btn:hover:not(:disabled) {
  background: #dcfce7;
  color: #16a34a;
}

.enter-btn:hover {
  background: #dbeafe;
  color: #2563eb;
}

.current-selection {
  margin-top: 16px;
  padding: 12px;
  background: #f0f9ff;
  border-radius: 8px;
  border: 1px solid #e0f2fe;
}

.selection-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #0c4a6e;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #e5e7eb;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-secondary {
  background: #f9fafb;
  color: #374151;
  border-color: #d1d5db;
}

.btn-secondary:hover {
  background: #f3f4f6;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>