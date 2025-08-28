<template>
  <div class="defect-list">
    <!-- 工具栏 -->
    <div class="list-toolbar">
      <div class="toolbar-left">
        <el-button 
          v-if="canCreate"
          type="primary" 
          :icon="Plus" 
          @click="$emit('add')"
        >
          新增缺陷
        </el-button>
        <el-button 
          :icon="Refresh" 
          @click="$emit('refresh')"
          :loading="loading"
        >
          刷新
        </el-button>
        <el-dropdown 
          v-if="selectedDefects.length > 0"
          @command="handleBatchCommand"
        >
          <el-button type="warning">
            批量操作 ({{ selectedDefects.length }})
            <el-icon><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="batch-assign">批量分配</el-dropdown-item>
              <el-dropdown-item command="batch-status">批量更新状态</el-dropdown-item>
              <el-dropdown-item command="batch-priority">批量设置优先级</el-dropdown-item>
              <el-dropdown-item command="batch-export" divided>导出选中</el-dropdown-item>
              <el-dropdown-item command="batch-delete" divided>批量删除</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      
      <div class="toolbar-right">
        <el-tooltip content="列表视图">
          <el-button 
            :type="viewMode === 'list' ? 'primary' : 'default'"
            :icon="List"
            @click="viewMode = 'list'"
            size="small"
          />
        </el-tooltip>
        <el-tooltip content="卡片视图">
          <el-button 
            :type="viewMode === 'card' ? 'primary' : 'default'"
            :icon="Grid"
            @click="viewMode = 'card'"
            size="small"
          />
        </el-tooltip>
        <el-divider direction="vertical" />
        <el-tooltip content="密集模式">
          <el-button 
            :type="isDense ? 'primary' : 'default'"
            :icon="Compass"
            @click="isDense = !isDense"
            size="small"
          />
        </el-tooltip>
      </div>
    </div>

    <!-- 列表视图 -->
    <div v-if="viewMode === 'list'" class="table-container">
      <el-table
        ref="tableRef"
        :data="defects"
        v-loading="loading"
        :size="isDense ? 'small' : 'default'"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
        stripe
        border
        style="width: 100%"
        :scroll-x="true"
      >
        <!-- 选择列 - 固定左侧 -->
        <el-table-column 
          type="selection" 
          width="50" 
          fixed="left"
          align="center"
        />
        
        <!-- ID列 -->
        <el-table-column 
          prop="id" 
          label="缺陷ID" 
          width="120"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <el-link 
              type="primary" 
              @click="$emit('view', row)"
              class="defect-id-link"
            >
              #{{ row.id }}
            </el-link>
          </template>
        </el-table-column>
        
        <!-- 标题列 -->
        <el-table-column 
          prop="title" 
          label="缺陷标题" 
          min-width="280"
          sortable="custom"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <div class="defect-title-cell">
              <div class="title-text">{{ row.title }}</div>
              <div v-if="row.tags && row.tags.length > 0" class="defect-tags">
                <el-tag 
                  v-for="tag in row.tags.slice(0, 2)" 
                  :key="tag"
                  size="small"
                  type="info"
                  class="tag-item"
                >
                  {{ tag }}
                </el-tag>
                <el-tag 
                  v-if="row.tags.length > 2"
                  size="small"
                  type="info"
                  class="tag-item"
                >
                  +{{ row.tags.length - 2 }}
                </el-tag>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <!-- 状态列 -->
        <el-table-column 
          prop="status" 
          label="状态" 
          width="100"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <el-tag 
              :type="getStatusTagType(row.status)"
              size="small"
            >
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <!-- 优先级列 -->
        <el-table-column 
          prop="priority" 
          label="优先级" 
          width="100"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <el-tag 
              :type="getPriorityTagType(row.priority)"
              size="small"
            >
              {{ getPriorityText(row.priority) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <!-- 严重程度列 -->
        <el-table-column 
          prop="severity" 
          label="严重程度" 
          width="110"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <el-tag 
              :type="getSeverityTagType(row.severity)"
              size="small"
            >
              {{ getSeverityText(row.severity) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <!-- 缺陷类型列 -->
        <el-table-column 
          prop="type" 
          label="缺陷类型" 
          width="120"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <span class="type-text">{{ getTypeText(row.type) }}</span>
          </template>
        </el-table-column>
        
        <!-- 项目列 -->
        <el-table-column 
          prop="project_name" 
          label="所属项目" 
          width="150"
          show-overflow-tooltip
          align="center"
        >
          <template #default="{ row }">
            <span class="project-name">{{ row.project_name || '未指定' }}</span>
          </template>
        </el-table-column>
        
        <!-- 报告人列 -->
        <el-table-column 
          prop="reporter_name" 
          label="报告人" 
          width="120"
          align="center"
        >
          <template #default="{ row }">
            <UserDisplay 
              :name="row.reporter_name || '未知用户'"
              :avatar="row.reporter_avatar"
              :avatar-size="24"
              :compact="true"
            />
          </template>
        </el-table-column>
        
        <!-- 处理人列 -->
        <el-table-column 
          prop="assignee_name" 
          label="处理人" 
          width="120"
          align="center"
        >
          <template #default="{ row }">
            <UserDisplay 
              v-if="row.assignee_name"
              :name="row.assignee_name"
              :avatar="row.assignee_avatar"
              :avatar-size="24"
              :compact="true"
            />
            <span v-else class="text-muted">未分配</span>
          </template>
        </el-table-column>
        
        <!-- 版本列 -->
        <el-table-column 
          prop="version" 
          label="版本" 
          width="100"
          align="center"
        >
          <template #default="{ row }">
            <span class="version-text">{{ row.version || '-' }}</span>
          </template>
        </el-table-column>
        
        <!-- 环境列 -->
        <el-table-column 
          prop="environment" 
          label="环境" 
          width="100"
          align="center"
        >
          <template #default="{ row }">
            <span class="environment-text">{{ row.environment || '-' }}</span>
          </template>
        </el-table-column>
        
        <!-- 创建时间列 -->
        <el-table-column 
          prop="created_at" 
          label="创建时间" 
          width="140"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <span class="date-text">{{ formatDateTime(row.created_at) }}</span>
          </template>
        </el-table-column>
        
        <!-- 更新时间列 -->
        <el-table-column 
          prop="updated_at" 
          label="更新时间" 
          width="140"
          sortable="custom"
          align="center"
        >
          <template #default="{ row }">
            <span class="date-text">{{ formatDateTime(row.updated_at) }}</span>
          </template>
        </el-table-column>
        
        <!-- 操作列 -->
        <el-table-column 
          label="操作" 
          width="160" 
          align="center"
          fixed="right"
        >
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button 
                size="small" 
                type="primary" 
                @click="$emit('view', row)"
                class="action-btn"
              >
                <el-icon><View /></el-icon>
                查看
              </el-button>
              <el-button 
                v-if="canUpdate"
                size="small" 
                type="warning" 
                @click="$emit('edit', row)"
                class="action-btn"
              >
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-dropdown 
                @command="(command) => handleRowCommand(command, row)"
                trigger="click"
              >
                <el-button size="small" type="info" class="action-btn">
                  更多
                  <el-icon><ArrowDown /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="assign">
                      <el-icon><User /></el-icon>
                      分配处理人
                    </el-dropdown-item>
                    <el-dropdown-item command="status">
                      <el-icon><Edit /></el-icon>
                      更新状态
                    </el-dropdown-item>
                    <el-dropdown-item command="priority">
                      <el-icon><Warning /></el-icon>
                      设置优先级
                    </el-dropdown-item>
                    <el-dropdown-item command="duplicate" divided>
                      <el-icon><CopyDocument /></el-icon>
                      复制缺陷
                    </el-dropdown-item>
                    <el-dropdown-item 
                      v-if="canDelete"
                      command="delete" 
                      divided
                      class="danger-item"
                    >
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 卡片视图 -->
    <div v-else class="card-container">
      <div class="defect-cards" v-loading="loading">
        <div 
          v-for="defect in defects" 
          :key="defect.id"
          class="defect-card"
          :class="{ 'selected': selectedDefects.includes(defect) }"
          @click="toggleSelection(defect)"
        >
          <div class="card-header">
            <div class="card-title">
              <el-checkbox 
                :model-value="selectedDefects.includes(defect)"
                @change="toggleSelection(defect)"
                @click.stop
              />
              <el-link 
                type="primary" 
                @click.stop="$emit('view', defect)"
                class="defect-id-link"
              >
                #{{ defect.id }}
              </el-link>
              <el-tag 
                :type="getPriorityTagType(defect.priority)"
                size="small"
              >
                {{ getPriorityText(defect.priority) }}
              </el-tag>
            </div>
            <div class="card-actions">
              <el-button 
                size="small" 
                type="primary" 
                link
                @click.stop="$emit('edit', defect)"
              >
                编辑
              </el-button>
            </div>
          </div>
          
          <div class="card-content">
            <h4 class="defect-title">{{ defect.title }}</h4>
            <p class="defect-description">{{ defect.description }}</p>
            
            <div class="defect-meta">
              <div class="meta-row">
                <span class="meta-label">状态:</span>
                <el-tag 
                  :type="getStatusTagType(defect.status)"
                  size="small"
                >
                  {{ getStatusText(defect.status) }}
                </el-tag>
              </div>
              <div class="meta-row">
                <span class="meta-label">严重程度:</span>
                <el-tag 
                  :type="getSeverityTagType(defect.severity)"
                  size="small"
                >
                  {{ getSeverityText(defect.severity) }}
                </el-tag>
              </div>
              <div class="meta-row">
                <span class="meta-label">类型:</span>
                <span>{{ getTypeText(defect.type) }}</span>
              </div>
              <div class="meta-row">
                <span class="meta-label">项目:</span>
                <span>{{ defect.project_name }}</span>
              </div>
            </div>
            
            <div class="defect-users">
              <div class="user-item">
                <span class="user-label">报告人:</span>
                <UserDisplay 
                  :name="defect.reporter_name || '未知用户'"
                  :avatar="defect.reporter_avatar"
                  :avatar-size="20"
                  :compact="true"
                />
              </div>
              <div class="user-item">
                <span class="user-label">处理人:</span>
                <UserDisplay 
                  v-if="defect.assignee_id"
                  :name="defect.assignee_name || '未知用户'"
                  :avatar="defect.assignee_avatar"
                  :avatar-size="20"
                  :compact="true"
                />
                <span v-else class="text-muted">未分配</span>
              </div>
            </div>
            
            <div v-if="defect.tags && defect.tags.length > 0" class="defect-tags">
              <el-tag 
                v-for="tag in defect.tags" 
                :key="tag"
                size="small"
                type="info"
              >
                {{ tag }}
              </el-tag>
            </div>
          </div>
          
          <div class="card-footer">
            <div class="footer-left">
              <span class="date-info">
                创建: {{ formatDate(defect.created_at) }}
              </span>
              <span 
                v-if="defect.due_date"
                class="date-info"
                :class="{ 'text-danger': isOverdue(defect.due_date) }"
              >
                截止: {{ formatDate(defect.due_date) }}
              </span>
            </div>
            <div class="footer-right">
              <el-button 
                size="small" 
                type="primary" 
                @click.stop="$emit('view', defect)"
              >
                查看详情
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div v-if="defects.length > 0" class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="limit"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 空状态 -->
    <el-empty 
      v-if="!loading && defects.length === 0"
      description="暂无缺陷数据"
      :image-size="120"
    >
      <el-button 
        v-if="canCreate"
        type="primary" 
        @click="$emit('add')"
      >
        创建第一个缺陷
      </el-button>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Plus,
  Refresh,
  ArrowDown,
  List,
  Grid,
  FullScreen,
  Compass,
  View,
  Edit,
  User,
  Warning,
  CopyDocument,
  Delete
} from '@element-plus/icons-vue';
import type { 
  Defect, 
  DefectStatus, 
  DefectSeverity, 
  DefectType 
} from '@/types';
import type { ExtendedPriority } from '@/constants/priority';
import UserDisplay from '@/components/common/UserDisplay.vue';
import {
  DEFECT_STATUS_OPTIONS,
  DEFECT_PRIORITY_OPTIONS,
  DEFECT_SEVERITY_OPTIONS,
  DEFECT_TYPE_OPTIONS,
  DEFECT_SOURCE_OPTIONS,
  getDefectStatusLabel,
  getDefectStatusTagType,
  getDefectPriorityLabel,
  getDefectPriorityTagType,
  getDefectSeverityLabel,
  getDefectSeverityTagType,
  getDefectTypeLabel,
  getDefectTypeTagType,
  getDefectSourceLabel,
  getDefectSourceTagType
} from '@/constants/defect';

// Props
interface Props {
  defects: Defect[];
  loading?: boolean;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  total?: number;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  total: 0
});

// Emits
interface Emits {
  (e: 'add'): void;
  (e: 'edit', defect: Defect): void;
  (e: 'delete', defect: Defect): void;
  (e: 'view', defect: Defect): void;
  (e: 'refresh'): void;
  (e: 'batch-action', action: string, defects: Defect[]): void;
  (e: 'sort-change', sortInfo: { prop: string; order: string }): void;
  (e: 'status-change', defect: Defect): void;
  (e: 'assign', defect: Defect): void;
  (e: 'page-change', page: number, size: number): void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const tableRef = ref();
const selectedDefects = ref<Defect[]>([]);
const viewMode = ref<'list' | 'card'>('list');
const isDense = ref(false);
const currentPage = ref(1);
const limit = ref(20);

// 使用统一的常量和函数
const getStatusText = getDefectStatusLabel;
const getPriorityText = getDefectPriorityLabel;
const getSeverityText = getDefectSeverityLabel;
const getTypeText = getDefectTypeLabel;
const getStatusTagType = getDefectStatusTagType;
const getPriorityTagType = getDefectPriorityTagType;
const getSeverityTagType = getDefectSeverityTagType;

// 格式化日期
const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString();
};

// 格式化日期时间
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-';
  const date = new Date(dateTime);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 检查是否逾期
const isOverdue = (due_date: string | null | undefined) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

// 选择处理
const handleSelectionChange = (selection: Defect[]) => {
  selectedDefects.value = selection;
};

const toggleSelection = (defect: Defect) => {
  const index = selectedDefects.value.findIndex(d => d.id === defect.id);
  if (index > -1) {
    selectedDefects.value.splice(index, 1);
  } else {
    selectedDefects.value.push(defect);
  }
};

// 排序处理
const handleSortChange = (sortInfo: any) => {
  emit('sort-change', {
    prop: sortInfo.prop,
    order: sortInfo.order
  });
};

// 批量操作
const handleBatchCommand = (command: string) => {
  emit('batch-action', command, selectedDefects.value);
};

// 行操作
const handleRowCommand = (command: string, defect: Defect) => {
  switch (command) {
    case 'assign':
      emit('assign', defect);
      break;
    case 'status':
      emit('status-change', defect);
      break;
    case 'priority':
      // TODO: 打开优先级设置对话框
      ElMessage.info('优先级设置功能开发中...');
      break;
    case 'duplicate':
      // TODO: 复制缺陷
      ElMessage.info('复制功能开发中...');
      break;
    case 'delete':
      emit('delete', defect);
      break;
  }
};

// 分页处理
const handleSizeChange = (size: number) => {
  limit.value = size;
  emit('page-change', currentPage.value, size);
};

const handleCurrentChange = (page: number) => {
  currentPage.value = page;
  emit('page-change', page, limit.value);
};
</script>

<style scoped lang="less">
@import '@/styles/defects/defect-list.less';
</style>