<template>
  <div class="document-trash">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <button class="back-btn" @click="goBack">
          <i class="fas fa-arrow-left"></i>
          返回文档管理
        </button>
        <h1 class="page-title">
          <i class="fas fa-trash-alt"></i>
          回收站
        </h1>
      </div>
      <div class="header-actions" v-if="trashDocuments.length > 0">
        <button class="action-btn danger" @click="emptyTrash" :disabled="loading">
          <i class="fas fa-trash"></i>
          清空回收站
        </button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <div class="loading-spinner">
        <i class="fas fa-spinner fa-spin"></i>
        <span>加载中...</span>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="trashDocuments.length === 0" class="empty-state">
      <div class="empty-icon">
        <i class="fas fa-trash-alt"></i>
      </div>
      <h3>回收站为空</h3>
      <p>删除的文档和文件夹将会出现在这里</p>
      <button class="btn-primary" @click="goBack">
        <i class="fas fa-arrow-left"></i>
        返回文档管理
      </button>
    </div>

    <!-- 文档列表 -->
    <div v-else class="trash-content">
      <div class="trash-info">
        <span class="item-count">共 {{ trashDocuments.length }} 个项目</span>
        <div class="batch-actions" v-if="selectedIds.size > 0">
          <span class="selected-count">已选择 {{ selectedIds.size }} 项</span>
          <button class="action-btn success" @click="restoreSelected">
            <i class="fas fa-undo"></i>
            恢复选中
          </button>
          <button class="action-btn danger" @click="deleteSelected">
            <i class="fas fa-trash"></i>
            永久删除
          </button>
        </div>
      </div>

      <!-- 文档网格 -->
      <div class="document-grid">
        <div 
          v-for="doc in trashDocuments" 
          :key="doc.id"
          class="document-card"
          :class="{ selected: selectedIds.has(doc.id) }"
          @click="toggleSelection(doc.id)"
        >
          <div class="card-header">
            <div class="card-checkbox">
              <input 
                type="checkbox" 
                :checked="selectedIds.has(doc.id)"
                @change="toggleSelection(doc.id)"
                @click.stop
              >
            </div>
            <div class="card-actions">
              <button class="action-btn small success" @click.stop="restoreDocument(doc)" title="恢复">
                <i class="fas fa-undo"></i>
              </button>
              <button class="action-btn small danger" @click.stop="deleteDocument(doc)" title="永久删除">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
          <div class="card-body">
            <div class="card-icon">
              <i :class="getIconClass(doc)"></i>
            </div>
            <div class="card-content">
              <div class="card-name" :title="doc.name">{{ doc.name }}</div>
              <div class="card-meta">
                <span class="card-type">{{ getTypeLabel(doc.type) }}</span>
                <span class="card-size" v-if="doc.size">{{ formatSize(doc.size) }}</span>
              </div>
              <div class="card-date">
                删除时间: {{ formatDate(doc.updated_at) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast 通知 -->
    <div class="toast-container">
      <div 
        v-for="toast in toasts" 
        :key="toast.id"
        :class="['toast', toast.type]"
      >
        <i :class="toast.type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'"></i>
        <span>{{ toast.message }}</span>
        <button class="toast-close" @click="removeToast(toast.id)">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { documentsApi } from '../api/documents';
import { documentErrorHandler } from '../utils/errorHandler';

interface Document {
  id: string;
  name: string;
  type: 'document' | 'folder' | 'image';
  size?: number;
  created_at: string;
  updated_at: string;
  parent_id?: string;
}

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const router = useRouter();
const loading = ref(false);
const trashDocuments = ref<Document[]>([]);
const selectedIds = ref<Set<string>>(new Set());
const toasts = ref<Toast[]>([]);

// 页面初始化
onMounted(() => {
  fetchTrashDocuments();
});



// 获取回收站文档列表
async function fetchTrashDocuments() {
  loading.value = true;
  try {
    const response = await documentsApi.getTrashDocuments();
    trashDocuments.value = Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('获取回收站文档失败:', error);
    const friendlyMessage = documentErrorHandler.trash.getTrashDocuments(error);
    showToast(friendlyMessage, 'error');
    trashDocuments.value = [];
  } finally {
    loading.value = false;
  }
}

// 返回文档管理页面
function goBack() {
  router.push('/documents');
}

// 选择/取消选择文档
function toggleSelection(id: string) {
  if (selectedIds.value.has(id)) {
    selectedIds.value.delete(id);
  } else {
    selectedIds.value.add(id);
  }
  selectedIds.value = new Set(selectedIds.value);
}

// 恢复单个文档
async function restoreDocument(doc: Document) {
  try {
    await documentsApi.restoreDocument(doc.id);
    showToast(`已恢复 "${doc.name}"`, 'success');
    await fetchTrashDocuments();
    selectedIds.value.clear();
  } catch (error) {
    console.error('恢复文档失败:', error);
    const friendlyMessage = documentErrorHandler.trash.restoreDocument(error);
    showToast(friendlyMessage, 'error');
  }
}

// 永久删除单个文档
async function deleteDocument(doc: Document) {
  if (!confirm(`确定要永久删除 "${doc.name}" 吗？此操作无法撤销！`)) {
    return;
  }
  
  try {
    await documentsApi.permanentDeleteDocument(doc.id);
    showToast(`已永久删除 "${doc.name}"`, 'success');
    await fetchTrashDocuments();
    selectedIds.value.clear();
  } catch (error) {
    console.error('永久删除文档失败:', error);
    const friendlyMessage = documentErrorHandler.trash.permanentDelete(error);
    showToast(friendlyMessage, 'error');
  }
}

// 恢复选中的文档
async function restoreSelected() {
  if (selectedIds.value.size === 0) return;
  
  const count = selectedIds.value.size;
  try {
    const promises = Array.from(selectedIds.value).map(id => 
      documentsApi.restoreDocument(id)
    );
    await Promise.all(promises);
    showToast(`已恢复 ${count} 个项目`, 'success');
    await fetchTrashDocuments();
    selectedIds.value.clear();
  } catch (error) {
    console.error('批量恢复失败:', error);
    const friendlyMessage = documentErrorHandler.trash.restoreDocument(error);
    showToast(`批量恢复失败：${friendlyMessage}`, 'error');
  }
}

// 永久删除选中的文档
async function deleteSelected() {
  if (selectedIds.value.size === 0) return;
  
  const count = selectedIds.value.size;
  if (!confirm(`确定要永久删除选中的 ${count} 个项目吗？此操作无法撤销！`)) {
    return;
  }
  
  try {
    const promises = Array.from(selectedIds.value).map(id => 
      documentsApi.permanentDeleteDocument(id)
    );
    await Promise.all(promises);
    showToast(`已永久删除 ${count} 个项目`, 'success');
    await fetchTrashDocuments();
    selectedIds.value.clear();
  } catch (error) {
    console.error('批量删除失败:', error);
    const friendlyMessage = documentErrorHandler.trash.permanentDelete(error);
    showToast(`批量删除失败：${friendlyMessage}`, 'error');
  }
}

// 清空回收站
async function emptyTrash() {
  if (!confirm('确定要清空回收站吗？此操作将永久删除所有项目，无法撤销！')) {
    return;
  }
  
  try {
    await documentsApi.emptyTrash();
    showToast('回收站已清空', 'success');
    await fetchTrashDocuments();
    selectedIds.value.clear();
  } catch (error) {
    console.error('清空回收站失败:', error);
    const friendlyMessage = documentErrorHandler.trash.emptyTrash(error);
    showToast(friendlyMessage, 'error');
  }
}

// 获取图标类名
function getIconClass(doc: Document): string {
  switch (doc.type) {
    case 'folder':
      return 'fas fa-folder icon-folder';
    case 'image':
      return 'fas fa-image icon-image';
    case 'document':
    default:
      return 'fas fa-file-alt icon-file';
  }
}

// 获取类型标签
function getTypeLabel(type: string): string {
  switch (type) {
    case 'folder':
      return '文件夹';
    case 'image':
      return '图片';
    case 'document':
    default:
      return '文档';
  }
}

// 格式化文件大小
function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 格式化日期
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// 显示Toast通知
function showToast(message: string, type: 'success' | 'error' = 'success') {
  const toast: Toast = {
    id: Date.now(),
    type,
    message
  };
  toasts.value.push(toast);
  
  setTimeout(() => {
    removeToast(toast.id);
  }, 3000);
}

// 移除Toast通知
function removeToast(id: number) {
  const index = toasts.value.findIndex(t => t.id === id);
  if (index > -1) {
    toasts.value.splice(index, 1);
  }
}
</script>

<style scoped>
.document-trash {
  padding: 24px;
  min-height: 100vh;
  background: var(--doc-bg-primary);
}

/* 页面头部 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--doc-border-color);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--doc-bg-secondary);
  border: 1px solid var(--doc-border-color);
  border-radius: 6px;
  color: var(--doc-text-primary);
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  background: var(--doc-primary-color);
  color: white;
  border-color: var(--doc-primary-color);
}

.page-title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: var(--doc-text-primary);
}

.page-title i {
  color: var(--doc-warning-color);
}

.header-actions {
  display: flex;
  gap: 12px;
}

/* 加载状态 */
.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
}

.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--doc-text-secondary);
}

.loading-spinner i {
  font-size: 32px;
  color: var(--doc-primary-color);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  text-align: center;
}

.empty-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--doc-bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
}

.empty-icon i {
  font-size: 32px;
  color: var(--doc-text-secondary);
}

.empty-state h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: var(--doc-text-primary);
}

.empty-state p {
  margin: 0 0 24px 0;
  color: var(--doc-text-secondary);
}

/* 回收站内容 */
.trash-content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.trash-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: var(--doc-bg-secondary);
  border-bottom: 1px solid var(--doc-border-color);
}

.item-count {
  color: var(--doc-text-secondary);
  font-size: 14px;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.selected-count {
  color: var(--doc-primary-color);
  font-weight: 500;
  font-size: 14px;
}

/* 文档网格 */
.document-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  padding: 24px;
}

.document-card {
  background: white;
  border: 1px solid var(--doc-border-color);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.2s;
  cursor: pointer;
}

.document-card:hover {
  border-color: var(--doc-primary-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.document-card.selected {
  border-color: var(--doc-primary-color);
  background: var(--doc-primary-light);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--doc-bg-secondary);
  border-bottom: 1px solid var(--doc-border-color);
}

.card-checkbox {
  display: flex;
  align-items: center;
}

.card-checkbox input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: var(--doc-primary-color);
}

.card-actions {
  display: flex;
  gap: 8px;
}

.card-body {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.card-icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-icon i {
  font-size: 24px;
}

.icon-folder {
  color: var(--doc-warning-color);
}

.icon-file {
  color: var(--doc-text-secondary);
}

.icon-image {
  color: var(--doc-success-color);
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-name {
  font-weight: 500;
  color: var(--doc-text-primary);
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-meta {
  display: flex;
  gap: 12px;
  margin-bottom: 4px;
}

.card-type {
  color: var(--doc-text-secondary);
  font-size: 12px;
}

.card-size {
  color: var(--doc-text-secondary);
  font-size: 12px;
}

.card-date {
  color: var(--doc-text-secondary);
  font-size: 12px;
}

/* 按钮样式 */
.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
  text-decoration: none;
}

.action-btn.small {
  padding: 4px 8px;
  font-size: 12px;
}

.action-btn.success {
  background: var(--doc-success-color);
  color: white;
}

.action-btn.success:hover {
  background: var(--doc-success-dark);
}

.action-btn.danger {
  background: var(--doc-danger-color);
  color: white;
}

.action-btn.danger:hover {
  background: var(--doc-danger-dark);
}

.action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: var(--doc-primary-color);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: var(--doc-primary-dark);
}

/* Toast 通知样式 */
.toast-container {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 300px;
  animation: slideIn 0.3s ease-out;
}

.toast.success {
  background: #f0f9ff;
  border: 1px solid #0ea5e9;
  color: #0c4a6e;
}

.toast.error {
  background: #fef2f2;
  border: 1px solid #ef4444;
  color: #991b1b;
}

.toast i {
  font-size: 16px;
}

.toast.success i {
  color: #0ea5e9;
}

.toast.error i {
  color: #ef4444;
}

.toast-close {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  margin-left: auto;
  opacity: 0.7;
  transition: opacity 0.2s;
}

.toast-close:hover {
  opacity: 1;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .document-trash {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .header-left {
    width: 100%;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }
  
  .document-grid {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }
  
  .trash-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .batch-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>