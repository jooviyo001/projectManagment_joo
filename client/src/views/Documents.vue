<template>
  <div class="document-management">
    <!-- 页面头部 -->
    <div class="document-header">
      <div class="header-title">
        <h1 class="page-title">文档管理</h1>
        <p class="page-subtitle">管理您的文档和文件夹，支持上传、下载、预览等操作</p>
      </div>
    </div>

    <!-- 面包屑导航 -->
    <div class="breadcrumb-navigation" v-if="breadcrumbs.length">
      <button class="back-button" type="button" @click="goUp" :disabled="!canGoUp">
        <i class="fas fa-arrow-left"></i>
        返回上级
      </button>
      <div class="breadcrumb-path">
        <div
          v-for="(b, i) in breadcrumbs"
          :key="b.id"
          class="breadcrumb-item"
        >
          <a href="javascript:void(0)" @click="goTo(b.id)" class="breadcrumb-link">{{ b.name }}</a>
          <span v-if="i < breadcrumbs.length - 1" class="breadcrumb-separator">
            <i class="fas fa-chevron-right"></i>
          </span>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="document-toolbar">
      <div class="toolbar-left">
        <div class="search-container">
          <div class="search-input-wrapper">
            <i class="fas fa-search search-icon"></i>
            <input
              v-model="keyword"
              type="text"
              placeholder="搜索文档或文件夹..."
              @keyup.enter="onSearch"
              class="search-input"
            />
            <button class="search-button" @click="onSearch">搜索</button>
          </div>
        </div>

        <div class="filter-controls">
          <div class="select-group">
            <label class="select-label">排序:</label>
            <select v-model="sortBy" @change="fetchList()" class="select-input">
              <option value="name">名称</option>
              <option value="created_at">创建时间</option>
              <option value="updated_at">更新时间</option>
              <option value="size">大小</option>
            </select>
          </div>
          <div class="select-group">
            <select v-model="sortOrder" @change="fetchList()" class="select-input">
              <option value="asc">升序</option>
              <option value="desc">降序</option>
            </select>
          </div>

          <div class="view-toggle">
            <button
              :class="{ active: viewMode === 'grid' }"
              class="view-button"
              @click="viewMode = 'grid'"
              title="网格视图"
            >
              <i class="fas fa-th"></i>
              网格
            </button>
            <button
              :class="{ active: viewMode === 'list' }"
              class="view-button"
              @click="viewMode = 'list'"
              title="列表视图"
            >
              <i class="fas fa-list"></i>
              列表
            </button>
          </div>
        </div>
      </div>

      <div class="toolbar-right">
        <div class="action-buttons">
          <button class="action-btn primary" @click="openCreateFolder">
            <i class="fas fa-folder-plus"></i>
            新建文件夹
          </button>
          <label class="action-btn secondary">
            <i class="fas fa-upload"></i>
            上传文件
            <input type="file" hidden @change="onUpload" />
          </label>
          <button class="action-btn secondary" @click="onUploadBatch">
            <i class="fas fa-cloud-upload-alt"></i>
            批量上传
          </button>
          <button class="action-btn danger" @click="goTrash">
            <i class="fas fa-trash-alt"></i>
            回收站
          </button>
        </div>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="document-content">
      <!-- 空状态 -->
      <div v-if="!documents.length" class="empty-state">
        <div class="empty-icon">
          <i class="fas fa-folder-open"></i>
        </div>
        <div class="empty-title">暂无文档</div>
        <div class="empty-description">这个文件夹是空的，您可以上传文件或创建新的文件夹</div>
        <div class="empty-actions">
          <button class="empty-action-btn primary" @click="openCreateFolder">
            <i class="fas fa-folder-plus"></i>
            新建文件夹
          </button>
          <label class="empty-action-btn secondary">
            <i class="fas fa-upload"></i>
            上传文件
            <input type="file" hidden @change="onUpload" />
          </label>
        </div>
      </div>

      <!-- 网格视图 -->
      <div v-else-if="viewMode === 'grid'" class="document-grid">
        <div class="grid-container">
          <div
            class="document-card"
            v-for="d in documents"
            :key="d.id"
            @dblclick="open(d)"
            @contextmenu.prevent.stop="openContextMenu($event, d)"
            :class="{ selected: selectedIds.has(d.id) }"
          >
            <div class="card-header">
              <div class="card-checkbox">
                <input 
                  type="checkbox" 
                  :checked="selectedIds.has(d.id)" 
                  @change="toggleOne(d.id)"
                  @click.stop
                />
              </div>
              <div class="card-actions">
                <button class="card-action-btn" @click.stop="open(d)" title="打开">
                  <i class="fas fa-eye"></i>
                </button>
                <button class="card-action-btn" @click.stop="rename(d)" title="重命名">
                  <i class="fas fa-edit"></i>
                </button>
                <button class="card-action-btn danger" @click.stop="remove(d)" title="删除">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
            <div class="card-body">
              <div class="card-icon">
                <i :class="getIcon(d)" :title="d.type"></i>
              </div>
              <div class="card-content">
                <div class="card-name" :title="d.name">{{ d.name }}</div>
                <div class="card-meta">
                  <span class="card-type">{{ d.type === 'folder' ? '文件夹' : '文档' }}</span>
                  <span v-if="d.size !== undefined && d.size !== null" class="card-size">
                    {{ formatSize(d.size) }}
                  </span>
                </div>
                <div class="card-date">
                  {{ formatDate(d.updated_at) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 列表视图 -->
      <div v-else class="document-list">
        <div class="list-container">
          <table class="document-table">
            <thead>
              <tr class="table-header">
                <th class="checkbox-column">
                  <input 
                    type="checkbox" 
                    :checked="isAllChecked" 
                    @change="toggleAll"
                    class="table-checkbox"
                  />
                </th>
                <th class="name-column sortable" @click="onSort('name')">
                  <span class="column-title">名称</span>
                  <i class="sort-icon" v-if="sortBy === 'name'" :class="sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                </th>
                <th class="type-column sortable" @click="onSort('type')">
                  <span class="column-title">类型</span>
                  <i class="sort-icon" v-if="sortBy === 'type'" :class="sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                </th>
                <th class="size-column sortable" @click="onSort('size')">
                  <span class="column-title">大小</span>
                  <i class="sort-icon" v-if="sortBy === 'size'" :class="sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                </th>
                <th class="date-column sortable" @click="onSort('updated_at')">
                  <span class="column-title">更新时间</span>
                  <i class="sort-icon" v-if="sortBy === 'updated_at'" :class="sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                </th>
                <th class="user-column">更新人</th>
                <th class="date-column sortable" @click="onSort('created_at')">
                  <span class="column-title">创建时间</span>
                  <i class="sort-icon" v-if="sortBy === 'created_at'" :class="sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                </th>
                <th class="user-column">创建人</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                class="table-row" 
                v-for="d in documents" 
                :key="d.id" 
                @dblclick="open(d)" 
                @contextmenu.prevent.stop="openContextMenu($event, d)"
                :class="{ selected: selectedIds.has(d.id) }"
              >
                <td class="checkbox-cell">
                  <input 
                    type="checkbox" 
                    :checked="selectedIds.has(d.id)" 
                    @change="toggleOne(d.id)"
                    class="row-checkbox"
                  />
                </td>
                <td class="name-cell">
                  <div class="file-info" @click.stop="open(d)">
                    <i :class="getIcon(d)" class="file-icon"></i>
                    <span class="file-name" :title="d.name">{{ d.name }}</span>
                  </div>
                </td>
                <td class="type-cell">
                  <span class="type-badge" :class="d.type">
                    {{ d.type === 'folder' ? '文件夹' : '文档' }}
                  </span>
                </td>
                <td class="size-cell">
                  <span class="size-value">
                    {{ (d.size === undefined || d.size === null) ? '-' : formatSize(d.size) }}
                  </span>
                </td>
                <td class="date-cell">
                  <span class="date-value" :title="formatDate(d.updated_at)">
                    {{ formatDate(d.updated_at) }}
                  </span>
                </td>
                <td class="user-cell">
                  <span class="user-name">{{ getUpdatedByName(d) || '-' }}</span>
                </td>
                <td class="date-cell">
                  <span class="date-value" :title="formatDate(d.created_at)">
                    {{ formatDate(d.created_at) }}
                  </span>
                </td>
                <td class="user-cell">
                  <span class="user-name">{{ getCreatedByName(d) || '-' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 批量操作面板 -->
      <div v-if="selectedIds.size" class="batch-operations">
        <div class="batch-info">
          <i class="fas fa-check-circle"></i>
          <span class="batch-count">已选择 {{ selectedIds.size }} 项</span>
        </div>
        <div class="batch-actions">
          <button class="batch-btn primary" @click="handleBatchMove(Array.from(selectedIds).map(id => documents.find(d => d.id === id)).filter((d): d is Document => d !== undefined))">
            <i class="fas fa-arrows-alt"></i>
            批量移动
          </button>
          <button class="batch-btn secondary" @click="handleBatchCopy(Array.from(selectedIds).map(id => documents.find(d => d.id === id)).filter((d): d is Document => d !== undefined))">
            <i class="fas fa-copy"></i>
            批量复制
          </button>
          <button class="batch-btn danger" @click="removeBatch">
            <i class="fas fa-trash-alt"></i>
            批量删除
          </button>
          <button class="batch-btn secondary" @click="selectedIds.clear(); selectedIds = new Set(selectedIds)">
            <i class="fas fa-times"></i>
            取消选择
          </button>
        </div>
      </div>
    </div>

    <!-- 分页控件 -->
    <div class="pagination-container" v-if="total > 0">
      <div class="pagination-info">
        <span class="info-text">共 {{ total }} 项，每页显示</span>
        <select v-model.number="limit" @change="onPageSizeChange" class="page-size-select">
          <option :value="10">10</option>
          <option :value="20">20</option>
          <option :value="50">50</option>
          <option :value="100">100</option>
        </select>
        <span class="info-text">项</span>
      </div>
      <div class="pagination-controls">
        <button 
          class="pagination-btn" 
          :disabled="page <= 1" 
          @click="onFirst"
          title="首页"
        >
          <i class="fas fa-angle-double-left"></i>
          首页
        </button>
        <button 
          class="pagination-btn" 
          :disabled="page <= 1" 
          @click="onPrev"
          title="上一页"
        >
          <i class="fas fa-chevron-left"></i>
          上一页
        </button>
        <div class="page-info">
          <span class="current-page">{{ page }}</span>
          <span class="page-separator">/</span>
          <span class="total-pages">{{ totalPages }}</span>
        </div>
        <button 
          class="pagination-btn" 
          :disabled="page >= totalPages" 
          @click="onNext"
          title="下一页"
        >
          下一页
          <i class="fas fa-chevron-right"></i>
        </button>
        <button 
          class="pagination-btn" 
          :disabled="page >= totalPages" 
          @click="onLast"
          title="末页"
        >
          末页
          <i class="fas fa-angle-double-right"></i>
        </button>
      </div>
    </div>

    <!-- 批量操作面板 -->
     <DocumentBatchActions
       v-if="selectedIds.size > 0"
       :selected-documents="Array.from(selectedIds).map(id => documents.find(d => d.id === id)).filter((d): d is Document => d !== undefined)"
       :current-parent-id="parentId"
       @move="handleBatchMove"
       @copy="handleBatchCopy"
       @delete="handleBatchDelete"
       @select-all="handleSelectAll"
       @deselect-all="handleDeselectAll"
       @refresh="fetchList"
     />

     <!-- 移动/复制模态框 -->
     <DocumentMoveModal
       v-if="showMoveModal"
       :visible="showMoveModal"
       :selected-documents="moveOperation.documents"
       :is-move="moveOperation.isMove"
       :current-parent-id="parentId"
       @confirm="handleMoveConfirm"
       @close="showMoveModal = false"
     />

    <!-- 新建文件夹模态框 -->
    <div v-if="showCreateFolder" class="modal-overlay" @click.self="cancelCreateFolder">
      <div class="modal-container">
        <div class="modal-header">
          <div class="modal-title">
            <i class="fas fa-folder-plus"></i>
            <h3>新建文件夹</h3>
          </div>
          <button class="modal-close-btn" @click="cancelCreateFolder" title="关闭">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label for="folder-name" class="form-label">文件夹名称</label>
            <input
              id="folder-name"
              v-model="createFolderName"
              type="text"
              placeholder="请输入文件夹名称"
              class="form-input"
              @keyup.enter="submitCreateFolder"
              autofocus
            />
          </div>
        </div>
        <div class="modal-footer">
          <button class="modal-btn secondary" @click="cancelCreateFolder">
            取消
          </button>
          <button 
            class="modal-btn primary" 
            :disabled="!createFolderName.trim()" 
            @click="submitCreateFolder"
          >
            <i class="fas fa-check"></i>
            确定
          </button>
        </div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <div v-if="contextMenu.visible" class="context-menu-overlay" @click="closeContextMenu"></div>
    <div
      v-if="contextMenu.visible"
      class="context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      @click.stop
    >
      <button class="context-menu-item" @click="openContextAction()">
        <i class="fas fa-eye"></i>
        <span>{{ contextMenu.target?.type === 'folder' ? '打开' : '预览/打开' }}</span>
      </button>
      <button
        class="context-menu-item"
        v-if="contextMenu.target?.type === 'document'"
        @click="downloadContext()"
      >
        <i class="fas fa-download"></i>
        <span>下载</span>
      </button>
      <button class="context-menu-item" @click="renameContext()">
        <i class="fas fa-edit"></i>
        <span>重命名</span>
      </button>
      <button class="context-menu-item" @click="moveContext()">
        <i class="fas fa-arrows-alt"></i>
        <span>移动</span>
      </button>
      <button class="context-menu-item" @click="copyContext()">
        <i class="fas fa-copy"></i>
        <span>复制</span>
      </button>
      <div class="context-menu-divider"></div>
      <button class="context-menu-item danger" @click="removeContext()">
        <i class="fas fa-trash-alt"></i>
        <span>删除</span>
      </button>
    </div>

    <!-- Toast 通知 -->
    <div class="toast-container">
      <div 
        v-for="toast in toasts" 
        :key="toast.id"
        class="toast"
        :class="toast.type"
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

<script lang="ts" setup>
import { onMounted, ref, computed } from 'vue';
import documentsApi, { type Document, documentUtils } from '@/api/documents';
import { useRouter } from 'vue-router';
import DocumentMoveModal from '@/components/documents/DocumentMoveModal.vue';
import DocumentBatchActions from '@/components/documents/DocumentBatchActions.vue';
import { documentErrorHandler } from '@/utils/errorHandler';
import '@/styles/documents/documents.scss';

type ViewMode = 'grid' | 'list';
type BreadcrumbItem = { id: string; name: string; type: 'document' | 'folder'; created_at: string; updated_at: string };
const router = useRouter();

const viewMode = ref<ViewMode>('list');
const keyword = ref('');
const sortBy = ref<'name' | 'created_at' | 'updated_at' | 'size' | 'type'>('name');
const sortOrder = ref<'asc' | 'desc'>('asc');

const parentId = ref<string>('0');
const page = ref<number>(1);
const limit = ref<number>(20);
const total = ref<number>(0);

const documents = ref<Document[]>([]);
const breadcrumbs = ref<BreadcrumbItem[]>([]);

const selectedIds = ref<Set<string>>(new Set());
const isAllChecked = computed(() => {
  if (!documents.value.length) return false;
  return documents.value.every(d => selectedIds.value.has(d.id));
});

// 前端导航栈与是否可返回
const navStack = ref<string[]>([]);
const canGoUp = computed(() => navStack.value.length > 0 || breadcrumbs.value.length > 1 || parentId.value !== '0');

onMounted(async () => {
  await fetchPath();
  await fetchList();
});

async function fetchList() {
  try {
    const res = await documentsApi.getDocuments({
      parentId: parentId.value,
      page: page.value,
      limit: limit.value,
      // 后端不支持 type 排序：传 name 给后端，之后前端二次按类型排序
      sortBy: (sortBy.value === 'type' ? 'name' : sortBy.value),
      sortOrder: sortOrder.value,
    });
    documents.value = res.documents || [];
    total.value = res.total || 0;
    // 清空选择
    selectedIds.value.clear();

    // 列表模式 + 类型排序：前端按类型对当前页排序
    if (viewMode.value === 'list' && sortBy.value === 'type') {
      applyLocalTypeSort();
    }
  } catch (error) {
    console.error('获取文档列表失败:', error);
    showToast(documentErrorHandler.list.getErrorMessage(error), 'error');
  }
}

async function fetchPath() {
  const root: BreadcrumbItem = { id: '0', name: '根目录', type: 'folder', created_at: '', updated_at: '' };
  if (!parentId.value || parentId.value === '0') {
    breadcrumbs.value = [root];
    return;
  }
  try {
    const resp = await documentsApi.getDocumentPath(parentId.value);
    const raw = Array.isArray((resp as any)?.data) ? (resp as any).data : [];
    const chain: BreadcrumbItem[] = raw.map((x: any) => ({
      id: String(x?.id ?? '0'),
      name: String(x?.name ?? ''),
      type: String(x?.type ?? 'folder').toLowerCase() === 'document' ? 'document' : 'folder',
      created_at: String(x?.created_at ?? ''),
      updated_at: String(x?.updated_at ?? ''),
    }));
    // 接口返回为自根到当前
    breadcrumbs.value = chain.length ? chain : [root];
  } catch (error) {
    console.error('获取路径失败:', error);
    breadcrumbs.value = [root];
    showToast(documentErrorHandler.navigation.getErrorMessage(error), 'error');
  }
}

function getIcon(d: Document) {
  if (d.type === 'folder') return 'icon-folder';
  return documentUtils.isImage(d.name) ? 'icon-image' : 'icon-file';
}

function formatSize(bytes?: number) {
  if (bytes === undefined || bytes === null) return '-';
  return documentUtils.formatFileSize(bytes);
}

function formatDate(v?: string) {
  if (!v) return '';
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return v;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return v;
  }
}

function getCreatedByName(d: Document): string {
  const anyd = d as any;
  return anyd.creator_name || d.createdBy?.name || anyd.created_by_name || anyd.creator?.name || anyd.createdByName || '';
}

function getUpdatedByName(d: Document): string {
  const anyd = d as any;
  return anyd.updater_name || anyd.updatedBy?.name || anyd.updated_by_name || anyd.updater?.name || anyd.updatedByName || '';
}

async function onSearch() {
  if (!keyword.value) {
    page.value = 1;
    await fetchList();
    return;
  }
  try {
    const res = await documentsApi.searchDocuments(keyword.value, parentId.value);
    const records = Array.isArray(res.data) ? res.data : [];
    documents.value = records;
    // 搜索不显示分页：将 total 限制为不超过 limit，避免触发分页
    total.value = Math.min(records.length, limit.value);
  } catch (error) {
    console.error('搜索文档失败:', error);
    showToast(documentErrorHandler.search.getErrorMessage(error), 'error');
  }
}

function onPrev() {
  if (page.value <= 1) return;
  page.value -= 1;
  fetchList();
}
function onNext() {
  const max = Math.ceil(total.value / limit.value);
  if (page.value >= max) return;
  page.value += 1;
  fetchList();
}

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit.value)));

function onFirst() {
  if (page.value <= 1) return;
  page.value = 1;
  fetchList();
}
function onLast() {
  const max = Math.ceil(total.value / limit.value) || 1;
  if (page.value >= max) return;
  page.value = max;
  fetchList();
}
function onPageSizeChange() {
  page.value = 1;
  fetchList();
}

async function goTo(id: string) {
  if (id !== parentId.value) {
    // 记录当前目录到返回栈
    navStack.value.push(parentId.value);
  }
  parentId.value = id;
  page.value = 1;
  await fetchPath();
  await fetchList();
  // 返回根目录时清空历史
  if (id === '0') {
    navStack.value = [];
  }
}

async function goUp() {
  let target: string | null = null;
  if (navStack.value.length > 0) {
    target = navStack.value.pop() || null;
  } else if (breadcrumbs.value.length > 1) {
    target = breadcrumbs.value[breadcrumbs.value.length - 2].id;
  } else if (parentId.value !== '0') {
    // 后端未提供路径时，最起码回到根目录
    target = '0';
  }
  if (!target) return;
  parentId.value = target;
  page.value = 1;
  await fetchPath();
  await fetchList();
}

async function open(d: Document) {
  if (d.type === 'folder') {
    await goTo(d.id);
    return;
  }
  // 跳转到预览/编辑页
  router.push({ name: 'DocumentEditor', params: { id: d.id }, query: { name: d.name } });
}

const showCreateFolder = ref(false);
const createFolderName = ref('');
const showMoveModal = ref(false);
const moveOperation = ref<{ isMove: boolean; documents: Document[] }>({ isMove: true, documents: [] });

// Toast 通知
const toasts = ref<Array<{ id: number; message: string; type: 'success' | 'error' }>>([]);
let toastId = 0;

// Toast 通知函数
function removeToast(id: number) {
  const index = toasts.value.findIndex(toast => toast.id === id);
  if (index > -1) {
    toasts.value.splice(index, 1);
  }
}

function openCreateFolder() {
  createFolderName.value = '';
  showCreateFolder.value = true;
}

function cancelCreateFolder() {
  showCreateFolder.value = false;
  // 清空输入框内容
  createFolderName.value = '';
}

// 简易 Toast 提示
function ensureToastContainer(): HTMLElement {
  let el = document.querySelector('.doc-toast-container') as HTMLElement | null;
  if (!el) {
    el = document.createElement('div');
    el.className = 'doc-toast-container';
    document.body.appendChild(el);
  }
  return el;
}
function showToast(message: string, type: 'success' | 'error' = 'success') {
  const container = ensureToastContainer();
  const item = document.createElement('div');
  item.className = `doc-toast ${type}`;
  item.textContent = message;
  container.appendChild(item);
  setTimeout(() => {
    item.classList.add('leaving');
    setTimeout(() => {
      item.remove();
      if (!container.childElementCount) {
        container.remove();
      }
    }, 300);
  }, 2200);
}

async function submitCreateFolder() {
  const name = createFolderName.value.trim();
  if (!name) {
    showToast('请输入文件夹名称', 'error');
    return;
  }
  // 前端先行校验同名文件夹，避免触发 409 冲突
  const exists = documents.value.some(d => d.type === 'folder' && d.name === name);
  if (exists) {
    showToast('文件夹已存在，请更换名称', 'error');
    return;
  }
  try {
    await documentsApi.createFolder({ name, parentId: parentId.value });
    // 关闭模态框
    showCreateFolder.value = false;
    // 清空输入框
    createFolderName.value = '';
    // 刷新文件列表
    await fetchList();
    // 显示成功提示
    showToast('文件夹创建成功！', 'success');
  } catch (error: unknown) {
    console.error('创建文件夹失败:', error);
    showToast(documentErrorHandler.createFolder.getErrorMessage(error), 'error');
  }
}

async function onUpload(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    await documentsApi.uploadDocument({ file, parentId: parentId.value });
    input.value = '';
    await fetchList();
    showToast('文件上传成功！', 'success');
  } catch (error) {
    console.error('上传文件失败:', error);
    showToast(documentErrorHandler.upload.getErrorMessage(error), 'error');
    input.value = '';
  }
}

async function onUploadBatch() {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.onchange = async () => {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    try {
      // 后端已实现 /documents/upload/batch
      await documentsApi.uploadMultipleDocuments(files, parentId.value);
      await fetchList();
      showToast(`成功上传 ${files.length} 个文件！`, 'success');
    } catch (error) {
      console.error('批量上传失败:', error);
      showToast(documentErrorHandler.upload.getErrorMessage(error), 'error');
      // 如果后端未开启批量上传，可降级为逐个上传
      try {
        for (const f of files) {
          await documentsApi.uploadDocument({ file: f, parentId: parentId.value });
        }
        await fetchList();
        showToast(`成功上传 ${files.length} 个文件！`, 'success');
      } catch (fallbackError) {
        console.error('逐个上传也失败:', fallbackError);
        showToast(documentErrorHandler.upload.getErrorMessage(fallbackError), 'error');
      }
    }
  };
  input.click();
}

async function download(d: Document) {
  try {
    const blob = await documentsApi.downloadDocument(d.id);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = d.name;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast('文件下载成功！', 'success');
  } catch (error) {
    console.error('下载文件失败:', error);
    showToast(documentErrorHandler.download.getErrorMessage(error), 'error');
  }
}

async function rename(d: Document) {
  const name = window.prompt('重命名为：', d.name);
  if (!name || name === d.name) return;
  try {
    const updated = await documentsApi.renameDocument({ id: d.id, name });
    if (updated?.id) {
      await fetchList();
      showToast('重命名成功！', 'success');
    }
  } catch (error) {
    console.error('重命名失败:', error);
    showToast(documentErrorHandler.rename.getErrorMessage(error), 'error');
  }
}

// 打开移动模态框
function openMoveModal(documents: Document[], isMove: boolean = true) {
  moveOperation.value = { isMove, documents };
  showMoveModal.value = true;
}

// 处理移动/复制确认
async function handleMoveConfirm(data: { targetFolderId: string | null; isMove: boolean }) {
  const { targetFolderId, isMove } = data;
  const documents = moveOperation.value.documents;
  
  try {
    if (isMove) {
      // 批量移动
      for (const doc of documents) {
        await documentsApi.moveDocument({ id: doc.id, targetParentId: targetFolderId ?? undefined });
      }
      showToast(`成功移动 ${documents.length} 个项目`, 'success');
    } else {
      // 批量复制
      for (const doc of documents) {
        await documentsApi.copyDocument(doc.id, targetFolderId ?? undefined);
      }
      showToast(`成功复制 ${documents.length} 个项目`, 'success');
    }
    
    showMoveModal.value = false;
    selectedIds.value.clear();
    selectedIds.value = new Set(selectedIds.value);
    await fetchList();
  } catch (error) {
    console.error(`${isMove ? '移动' : '复制'}失败:`, error);
    const errorMessage = isMove 
      ? documentErrorHandler.move.getErrorMessage(error)
      : documentErrorHandler.copy.getErrorMessage(error);
    showToast(errorMessage, 'error');
  }
}

// 移动文档（单个）
async function move(d: Document) {
  openMoveModal([d], true);
}

// 复制文档（单个）
async function copyDoc(d: Document) {
  openMoveModal([d], false);
}

// 批量操作处理
function handleBatchMove(documents: Document[]) {
  openMoveModal(documents, true);
}

function handleBatchCopy(documents: Document[]) {
  openMoveModal(documents, false);
}

async function handleBatchDelete(documents: Document[]) {
  // 批量删除已在 DocumentBatchActions 组件中处理
  selectedIds.value.clear();
  selectedIds.value = new Set(selectedIds.value);
  await fetchList();
}

function handleSelectAll() {
  documents.value.forEach(d => selectedIds.value.add(d.id));
  selectedIds.value = new Set(selectedIds.value);
}

function handleDeselectAll() {
  selectedIds.value.clear();
  selectedIds.value = new Set(selectedIds.value);
}

async function remove(d: Document) {
  if (!window.confirm(`确认删除"${d.name}"吗？`)) return;
  try {
    await documentsApi.deleteDocument(d.id);
    await fetchList();
    showToast('删除成功！', 'success');
  } catch (error) {
    console.error('删除失败:', error);
    showToast(documentErrorHandler.delete.getErrorMessage(error), 'error');
  }
}

async function removeBatch() {
  if (!selectedIds.value.size) return;
  if (!window.confirm(`确认批量删除 ${selectedIds.value.size} 项吗？`)) return;
  const ids = Array.from(selectedIds.value);
  try {
    // 后端已实现 DELETE /documents/batch
    await documentsApi.deleteMultipleDocuments(ids);
    showToast(`成功删除 ${ids.length} 个项目`, 'success');
    await fetchList();
  } catch (error) {
    console.error('批量删除失败:', error);
    showToast(documentErrorHandler.delete.getErrorMessage(error), 'error');
    // 降级逐个
    try {
      for (const id of ids) {
        await documentsApi.deleteDocument(id);
      }
      showToast(`成功删除 ${ids.length} 个项目`, 'success');
      await fetchList();
    } catch (fallbackError) {
      console.error('逐个删除也失败:', fallbackError);
      showToast(documentErrorHandler.delete.getErrorMessage(fallbackError), 'error');
    }
  }
}

function toggleOne(id: string) {
  if (selectedIds.value.has(id)) {
    selectedIds.value.delete(id);
  } else {
    selectedIds.value.add(id);
  }
  selectedIds.value = new Set(selectedIds.value);
}

function toggleAll() {
  if (isAllChecked.value) {
    selectedIds.value.clear();
  } else {
    documents.value.forEach(d => selectedIds.value.add(d.id));
  }
  selectedIds.value = new Set(selectedIds.value);
}

function onSort(field: 'name' | 'size' | 'updated_at' | 'created_at' | 'type') {
  if (field === (sortBy.value as any)) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortBy.value = field as any;
    sortOrder.value = 'asc';
  }

  if (field === 'type') {
    // 列表模式：前端本地排序
    applyLocalTypeSort();
  } else {
    // 后端排序字段：重新拉取
    fetchList();
  }
}

function applyLocalTypeSort() {
  const factor = sortOrder.value === 'asc' ? 1 : -1;
  documents.value = [...documents.value].sort((a, b) => {
    const t = a.type.localeCompare(b.type);
    if (t !== 0) return t * factor;
    // 次级按名称
    return a.name.localeCompare(b.name) * factor;
  });
}

// 右键菜单状态与操作
const contextMenu = ref<{ visible: boolean; x: number; y: number; target: Document | null }>({
  visible: false,
  x: 0,
  y: 0,
  target: null
});

function openContextMenu(e: MouseEvent, d: Document) {
  e.preventDefault();
  const menuWidth = 200;
  const menuHeight = 240;
  let x = e.clientX;
  let y = e.clientY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (x + menuWidth > vw) x = Math.max(0, vw - menuWidth - 4);
  if (y + menuHeight > vh) y = Math.max(0, vh - menuHeight - 4);
  contextMenu.value = { visible: true, x, y, target: d };
}

function closeContextMenu() {
  contextMenu.value.visible = false;
}

function openContextAction() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  if (t.type === 'folder') {
    goTo(t.id);
  } else {
    open(t);
  }
}

function downloadContext() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  if (t.type === 'document') {
    download(t);
  }
}

function renameContext() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  rename(t);
}

function moveContext() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  move(t);
}

function copyContext() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  copyDoc(t);
}

function removeContext() {
  const t = contextMenu.value.target;
  if (!t) return;
  closeContextMenu();
  remove(t);
}

function goTrash() {
  // 跳转到回收站页面
  router.push('/documents/trash');
}
</script>

<style scoped>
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
</style>


