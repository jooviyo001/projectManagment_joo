<template>
  <div class="batch-actions" v-if="selectedDocuments.length > 0">
    <div class="batch-panel">
      <div class="selection-info">
        <i class="fas fa-check-circle"></i>
        <span class="selection-count">
          已选择 {{ selectedDocuments.length }} 个项目
        </span>
        <div class="selection-details">
          <span v-if="folderCount > 0">{{ folderCount }} 个文件夹</span>
          <span v-if="folderCount > 0 && documentCount > 0">，</span>
          <span v-if="documentCount > 0">{{ documentCount }} 个文档</span>
        </div>
      </div>

      <div class="batch-actions-buttons">
        <!-- 移动按钮 -->
        <button 
          class="action-btn move-btn"
          @click="handleMove"
          :disabled="processing"
          title="移动选中的项目"
        >
          <i class="fas fa-arrows-alt"></i>
          <span>移动</span>
        </button>

        <!-- 复制按钮 -->
        <button 
          class="action-btn copy-btn"
          @click="handleCopy"
          :disabled="processing"
          title="复制选中的项目"
        >
          <i class="fas fa-copy"></i>
          <span>复制</span>
        </button>

        <!-- 下载按钮 -->
        <button 
          class="action-btn download-btn"
          @click="handleBatchDownload"
          :disabled="processing || !hasDownloadableItems"
          title="下载选中的文档"
        >
          <i class="fas fa-download"></i>
          <span>下载</span>
        </button>

        <!-- 删除按钮 -->
        <button 
          class="action-btn delete-btn"
          @click="handleDelete"
          :disabled="processing"
          title="删除选中的项目"
        >
          <i class="fas fa-trash"></i>
          <span>删除</span>
        </button>

        <!-- 更多操作下拉菜单 -->
        <div class="dropdown" ref="dropdownRef">
          <button 
            class="action-btn more-btn"
            @click="toggleDropdown"
            :disabled="processing"
            title="更多操作"
          >
            <i class="fas fa-ellipsis-v"></i>
          </button>
          
          <div class="dropdown-menu" v-show="showDropdown">
            <button 
              class="dropdown-item"
              @click="handleSelectAll"
            >
              <i class="fas fa-check-double"></i>
              全选
            </button>
            <button 
              class="dropdown-item"
              @click="handleDeselectAll"
            >
              <i class="fas fa-times"></i>
              取消选择
            </button>
            <div class="dropdown-divider"></div>
            <button 
              class="dropdown-item"
              @click="handleShowDetails"
            >
              <i class="fas fa-info-circle"></i>
              查看详情
            </button>
            <button 
              class="dropdown-item"
              @click="handleExportList"
            >
              <i class="fas fa-file-export"></i>
              导出列表
            </button>
          </div>
        </div>

        <!-- 关闭按钮 -->
        <button 
          class="action-btn close-btn"
          @click="handleDeselectAll"
          title="取消选择"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>

    <!-- 进度指示器 -->
    <div class="progress-indicator" v-if="processing">
      <div class="progress-bar">
        <div 
          class="progress-fill" 
          :style="{ width: `${progress}%` }"
        ></div>
      </div>
      <div class="progress-text">
        {{ progressText }}
      </div>
    </div>
  </div>

  <!-- 确认删除对话框 -->
  <div class="modal-overlay" v-if="showDeleteConfirm" @click="cancelDelete">
    <div class="modal-container" @click.stop>
      <div class="modal-header">
        <h3 class="modal-title">
          <i class="fas fa-exclamation-triangle text-red-500"></i>
          确认删除
        </h3>
      </div>
      
      <div class="modal-body">
        <p class="warning-text">
          您确定要删除以下 {{ selectedDocuments.length }} 个项目吗？
        </p>
        
        <div class="delete-list">
          <div 
            v-for="doc in selectedDocuments.slice(0, 5)" 
            :key="doc.id"
            class="delete-item"
          >
            <i :class="getDocumentIcon(doc)"></i>
            <span>{{ doc.name }}</span>
          </div>
          <div v-if="selectedDocuments.length > 5" class="more-items">
            还有 {{ selectedDocuments.length - 5 }} 个项目...
          </div>
        </div>
        
        <p class="danger-text">
          <i class="fas fa-exclamation-circle"></i>
          此操作不可撤销，请谨慎操作！
        </p>
      </div>
      
      <div class="modal-footer">
        <button class="btn btn-secondary" @click="cancelDelete">
          取消
        </button>
        <button 
          class="btn btn-danger" 
          @click="confirmDelete"
          :disabled="processing"
        >
          <i v-if="processing" class="fas fa-spinner fa-spin"></i>
          <i v-else class="fas fa-trash"></i>
          {{ processing ? '删除中...' : '确认删除' }}
        </button>
      </div>
    </div>
  </div>

  <!-- 详情对话框 -->
  <div class="modal-overlay" v-if="showDetails" @click="closeDetails">
    <div class="modal-container details-modal" @click.stop>
      <div class="modal-header">
        <h3 class="modal-title">
          <i class="fas fa-info-circle"></i>
          选中项目详情
        </h3>
        <button class="close-btn" @click="closeDetails">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="modal-body">
        <div class="details-summary">
          <div class="summary-item">
            <span class="label">总数量：</span>
            <span class="value">{{ selectedDocuments.length }} 个项目</span>
          </div>
          <div class="summary-item">
            <span class="label">文件夹：</span>
            <span class="value">{{ folderCount }} 个</span>
          </div>
          <div class="summary-item">
            <span class="label">文档：</span>
            <span class="value">{{ documentCount }} 个</span>
          </div>
          <div class="summary-item">
            <span class="label">总大小：</span>
            <span class="value">{{ formatTotalSize() }}</span>
          </div>
        </div>
        
        <div class="details-list">
          <div class="list-header">
            <span class="col-name">名称</span>
            <span class="col-type">类型</span>
            <span class="col-size">大小</span>
            <span class="col-date">修改时间</span>
          </div>
          
          <div class="list-body">
            <div 
              v-for="doc in selectedDocuments" 
              :key="doc.id"
              class="list-item"
            >
              <div class="col-name">
                <i :class="getDocumentIcon(doc)"></i>
                <span>{{ doc.name }}</span>
              </div>
              <div class="col-type">
                {{ doc.type === 'folder' ? '文件夹' : '文档' }}
              </div>
              <div class="col-size">
                {{ doc.size ? formatFileSize(doc.size) : '-' }}
              </div>
              <div class="col-date">
                {{ formatDate(doc.updated_at) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { documentsApi, documentUtils, type Document } from '@/api/documents';

interface Props {
  selectedDocuments: Document[];
  currentParentId?: string;
}

interface Emits {
  (e: 'move', documents: Document[]): void;
  (e: 'copy', documents: Document[]): void;
  (e: 'delete', documents: Document[]): void;
  (e: 'selectAll'): void;
  (e: 'deselectAll'): void;
  (e: 'refresh'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const processing = ref(false);
const progress = ref(0);
const progressText = ref('');
const showDropdown = ref(false);
const showDeleteConfirm = ref(false);
const showDetails = ref(false);
const dropdownRef = ref<HTMLElement>();

// 计算属性
const folderCount = computed(() => 
  props.selectedDocuments.filter(doc => doc.type === 'folder').length
);

const documentCount = computed(() => 
  props.selectedDocuments.filter(doc => doc.type === 'document').length
);

const hasDownloadableItems = computed(() => 
  props.selectedDocuments.some(doc => doc.type === 'document')
);

// 方法
const getDocumentIcon = (doc: Document): string => {
  if (doc.type === 'folder') {
    return 'fas fa-folder text-blue-500';
  }
  return `fas fa-${documentUtils.getFileTypeIcon(doc.name)} text-gray-500`;
};

const formatFileSize = (bytes: number): string => {
  return documentUtils.formatFileSize(bytes);
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatTotalSize = (): string => {
  const totalSize = props.selectedDocuments.reduce((sum, doc) => {
    return sum + (doc.size || 0);
  }, 0);
  return formatFileSize(totalSize);
};

// 操作处理
const handleMove = () => {
  emit('move', props.selectedDocuments);
};

const handleCopy = () => {
  emit('copy', props.selectedDocuments);
};

const handleDelete = () => {
  showDeleteConfirm.value = true;
};

const handleBatchDownload = async () => {
  const downloadableItems = props.selectedDocuments.filter(doc => doc.type === 'document');
  
  if (downloadableItems.length === 0) {
    return;
  }

  processing.value = true;
  progress.value = 0;
  progressText.value = '准备下载...';

  try {
    for (let i = 0; i < downloadableItems.length; i++) {
      const doc = downloadableItems[i];
      progressText.value = `正在下载: ${doc.name}`;
      
      try {
        const blob = await documentsApi.downloadDocument(doc.id);
        
        // 创建下载链接
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        // 添加延迟避免浏览器阻止多个下载
        if (i < downloadableItems.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (error) {
        console.error(`下载文档 ${doc.name} 失败:`, error);
      }
      
      progress.value = Math.round(((i + 1) / downloadableItems.length) * 100);
    }
    
    progressText.value = '下载完成';
    setTimeout(() => {
      processing.value = false;
      progress.value = 0;
      progressText.value = '';
    }, 1000);
  } catch (error) {
    console.error('批量下载失败:', error);
    processing.value = false;
    progress.value = 0;
    progressText.value = '';
  }
};

const handleSelectAll = () => {
  emit('selectAll');
  showDropdown.value = false;
};

const handleDeselectAll = () => {
  emit('deselectAll');
  showDropdown.value = false;
};

const handleShowDetails = () => {
  showDetails.value = true;
  showDropdown.value = false;
};

const handleExportList = () => {
  const csvContent = generateCSV();
  downloadCSV(csvContent, 'selected-documents.csv');
  showDropdown.value = false;
};

// 删除确认
const confirmDelete = async () => {
  processing.value = true;
  progress.value = 0;
  progressText.value = '正在删除...';

  try {
    // 尝试批量删除
    const ids = props.selectedDocuments.map(doc => doc.id);
    
    try {
      await documentsApi.deleteMultipleDocuments(ids);
      progressText.value = '删除完成';
    } catch (error) {
      // 如果批量删除失败，逐个删除
      for (let i = 0; i < props.selectedDocuments.length; i++) {
        const doc = props.selectedDocuments[i];
        progressText.value = `正在删除: ${doc.name}`;
        
        try {
          await documentsApi.deleteDocument(doc.id);
        } catch (error) {
          console.error(`删除文档 ${doc.name} 失败:`, error);
        }
        
        progress.value = Math.round(((i + 1) / props.selectedDocuments.length) * 100);
      }
    }
    
    emit('delete', props.selectedDocuments);
    emit('refresh');
    
    setTimeout(() => {
      showDeleteConfirm.value = false;
      processing.value = false;
      progress.value = 0;
      progressText.value = '';
    }, 1000);
  } catch (error) {
    console.error('删除失败:', error);
    processing.value = false;
    progress.value = 0;
    progressText.value = '';
  }
};

const cancelDelete = () => {
  showDeleteConfirm.value = false;
};

// 下拉菜单
const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value;
};

const closeDropdown = (event: Event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    showDropdown.value = false;
  }
};

// 详情对话框
const closeDetails = () => {
  showDetails.value = false;
};

// CSV导出
const generateCSV = (): string => {
  const headers = ['名称', '类型', '大小', '修改时间'];
  const rows = props.selectedDocuments.map(doc => [
    doc.name,
    doc.type === 'folder' ? '文件夹' : '文档',
    doc.size ? formatFileSize(doc.size) : '-',
    formatDate(doc.updated_at)
  ]);
  
  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
  
  return csvContent;
};

const downloadCSV = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// 生命周期
onMounted(() => {
  document.addEventListener('click', closeDropdown);
});

onUnmounted(() => {
  document.removeEventListener('click', closeDropdown);
});
</script>

<style scoped>
.batch-actions {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
}

.batch-panel {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  border: 1px solid #e5e7eb;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 20px;
  min-width: 600px;
}

.selection-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #374151;
}

.selection-info i {
  color: #10b981;
  font-size: 16px;
}

.selection-count {
  font-weight: 600;
  font-size: 14px;
}

.selection-details {
  font-size: 12px;
  color: #6b7280;
}

.batch-actions-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-btn {
  background: #f9fafb;
  border: 1px solid #d1d5db;
  color: #374151;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.action-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.move-btn:hover:not(:disabled) {
  background: #dbeafe;
  border-color: #3b82f6;
  color: #1d4ed8;
}

.copy-btn:hover:not(:disabled) {
  background: #f0fdf4;
  border-color: #22c55e;
  color: #15803d;
}

.download-btn:hover:not(:disabled) {
  background: #fef3c7;
  border-color: #f59e0b;
  color: #d97706;
}

.delete-btn:hover:not(:disabled) {
  background: #fef2f2;
  border-color: #ef4444;
  color: #dc2626;
}

.close-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #6b7280;
}

.dropdown {
  position: relative;
}

.dropdown-menu {
  position: absolute;
  bottom: 100%;
  right: 0;
  margin-bottom: 8px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  min-width: 160px;
  z-index: 1000;
}

.dropdown-item {
  width: 100%;
  background: none;
  border: none;
  color: #374151;
  cursor: pointer;
  padding: 10px 16px;
  font-size: 13px;
  text-align: left;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dropdown-item:hover {
  background: #f9fafb;
}

.dropdown-item:first-child {
  border-radius: 8px 8px 0 0;
}

.dropdown-item:last-child {
  border-radius: 0 0 8px 8px;
}

.dropdown-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 4px 0;
}

.progress-indicator {
  margin-top: 12px;
  background: white;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid #e5e7eb;
}

.progress-bar {
  width: 100%;
  height: 4px;
  background: #f3f4f6;
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: #3b82f6;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 12px;
  color: #6b7280;
  text-align: center;
}

/* 模态框样式 */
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
  max-width: 500px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.details-modal {
  max-width: 700px;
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

.btn-danger {
  background: #ef4444;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #dc2626;
}

.btn-danger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.warning-text {
  font-size: 16px;
  color: #374151;
  margin-bottom: 16px;
}

.delete-list {
  background: #fef2f2;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
  max-height: 200px;
  overflow-y: auto;
}

.delete-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  font-size: 14px;
  color: #374151;
}

.more-items {
  font-size: 12px;
  color: #6b7280;
  font-style: italic;
  margin-top: 8px;
}

.danger-text {
  color: #dc2626;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}

/* 详情对话框样式 */
.details-summary {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-item .label {
  font-weight: 500;
  color: #6b7280;
}

.summary-item .value {
  font-weight: 600;
  color: #111827;
}

.details-list {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.list-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1.5fr;
  gap: 16px;
  padding: 12px 16px;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
  font-weight: 600;
  font-size: 12px;
  color: #6b7280;
  text-transform: uppercase;
}

.list-body {
  max-height: 300px;
  overflow-y: auto;
}

.list-item {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1.5fr;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 14px;
}

.list-item:last-child {
  border-bottom: none;
}

.col-name {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #111827;
}

.col-type, .col-size, .col-date {
  color: #6b7280;
}
</style>