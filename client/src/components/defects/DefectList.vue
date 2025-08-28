<template>
  <div class="modern-defect-list">
    <!-- 智能工具栏 -->
    <div class="smart-toolbar">
      <div class="toolbar-section primary">
        <el-button 
          v-if="canCreate"
          type="primary" 
          :icon="Plus" 
          size="default"
          @click="$emit('add')"
          class="create-btn"
        >
          <span>新建缺陷</span>
        </el-button>
        
        <div class="quick-filters">
          <el-select 
            v-model="quickFilter" 
            placeholder="快速筛选" 
            size="default"
            style="width: 120px"
            @change="handleQuickFilter"
          >
            <el-option label="全部" value="all" />
            <el-option label="我的缺陷" value="mine" />
            <el-option label="待处理" value="open" />
            <el-option label="高优先级" value="high" />
            <el-option label="逾期" value="overdue" />
          </el-select>
          
          <el-input
            v-model="searchKeyword"
            placeholder="搜索缺陷..."
            :prefix-icon="Search"
            size="default"
            style="width: 200px"
            @input="handleSearch"
            clearable
          />
        </div>
      </div>
      
      <div class="toolbar-section secondary">
        <el-badge :value="selectedDefects.length" :hidden="selectedDefects.length === 0">
          <el-dropdown 
            v-if="selectedDefects.length > 0"
            @command="handleBatchCommand"
            trigger="click"
          >
            <el-button type="warning" size="default">
              批量操作
              <el-icon><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="batch-assign">
                  <el-icon><User /></el-icon>
                  批量分配
                </el-dropdown-item>
                <el-dropdown-item command="batch-status">
                  <el-icon><Edit /></el-icon>
                  批量更新状态
                </el-dropdown-item>
                <el-dropdown-item command="batch-priority">
                  <el-icon><Warning /></el-icon>
                  批量设置优先级
                </el-dropdown-item>
                <el-dropdown-item command="batch-export" divided>导出选中</el-dropdown-item>
                <el-dropdown-item command="batch-delete" divided class="danger-item">批量删除</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </el-badge>
        
        <div class="view-controls">
          <el-button-group>
            <el-button 
              :type="viewMode === 'card' ? 'primary' : ''"
              :icon="Grid"
              @click="viewMode = 'card'"
              size="default"
            />
            <el-button 
              :type="viewMode === 'list' ? 'primary' : ''"
              :icon="List"
              @click="viewMode = 'list'"
              size="default"
            />
          </el-button-group>
          
          <el-button 
            :icon="Refresh" 
            @click="$emit('refresh')"
            :loading="loading"
            size="default"
            title="刷新数据"
          />
        </div>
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
        
        <!-- ID列 - 固定左侧 -->
        <el-table-column 
          prop="id" 
          label="缺陷ID" 
          width="120"
          sortable="custom"
          fixed="left"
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
          min-width="200"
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
          width="90"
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
          width="90"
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
          width="100"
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
        
        <!-- 项目列 -->
        <el-table-column 
          prop="project_name" 
          label="所属项目" 
          width="130"
          show-overflow-tooltip
          align="center"
        >
          <template #default="{ row }">
            <span class="project-name">{{ row.project_name || '未指定' }}</span>
          </template>
        </el-table-column>
        
        <!-- 处理人列 -->
        <el-table-column 
          label="处理人" 
          width="130"
          align="center"
        >
          <template #default="{ row }">
            <div class="assignee-cell">
              <UserDisplay
                v-if="row.assignee_name"
                :name="row.assignee_name"
                :avatar="row.assignee_avatar"
                :role="row.assignee_role"
                :avatar-size="28"
                :compact="true"
                :show-role="false"
                :show-department_name="false"
              />
              <span v-else class="no-assignee">未分配</span>
            </div>
          </template>
        </el-table-column>
        
        <!-- 创建时间列 -->
        <el-table-column 
          label="创建时间" 
          width="120"
          align="center"
          prop="created_at"
          sortable="custom"
        >
          <template #default="{ row }">
            <div class="time-cell">
              <span class="time-value">{{ formatRelativeTime(row.created_at) }}</span>
            </div>
          </template>
        </el-table-column>
        
        <!-- 操作列 -->
        <el-table-column 
          label="操作" 
          width="100" 
          fixed="right"
          align="center"
        >
          <template #default="{ row }">
            <div class="action-buttons-modern">
              <el-button 
                size="small" 
                type="primary" 
                @click.stop="$emit('view', row)"
                class="action-btn-modern"
                link
              >
                查看
              </el-button>
              <el-dropdown 
                @command="(command) => handleRowCommand(command, row)"
                trigger="click"
                @click.stop
              >
                <el-button 
                  size="small" 
                  type="text" 
                  :icon="ArrowDown"
                  class="action-more-btn"
                />
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="edit" v-if="canUpdate">
                      <el-icon><Edit /></el-icon>
                      编辑
                    </el-dropdown-item>
                    <el-dropdown-item command="assign">
                      <el-icon><User /></el-icon>
                      分配
                    </el-dropdown-item>
                    <el-dropdown-item command="status">
                      <el-icon><Edit /></el-icon>
                      更新状态
                    </el-dropdown-item>
                    <el-dropdown-item command="duplicate" divided>
                      <el-icon><CopyDocument /></el-icon>
                      复制
                    </el-dropdown-item>
                    <el-dropdown-item 
                      command="delete" 
                      divided 
                      class="danger-item"
                      v-if="canDelete"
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

    <!-- 现代化卡片视图 -->
    <div v-else class="modern-card-container">
      <div v-loading="loading" class="defect-grid">
        <transition-group name="card-list" tag="div" class="card-grid">
          <div 
            v-for="defect in defects" 
            :key="defect.id"
            class="defect-card-modern"
            :class="{ 
              'selected': selectedDefects.includes(defect),
              'overdue': isOverdue(defect.due_date),
              'high-priority': defect.priority === 'high' || defect.priority === 'critical'
            }"
            @click="handleCardClick(defect)"
          >
            <!-- 卡片头部 -->
            <div class="card-header-modern">
              <div class="card-meta">
                <el-checkbox 
                  :model-value="selectedDefects.includes(defect)"
                  @change="toggleSelection(defect)"
                  @click.stop
                  class="card-checkbox"
                />
                <span class="defect-id">#{{ defect.id }}</span>
                <el-tag 
                  :type="getPriorityTagType(defect.priority)"
                  size="small"
                  class="priority-tag"
                >
                  {{ getPriorityText(defect.priority) }}
                </el-tag>
              </div>
              
              <div class="card-actions">
                <el-dropdown 
                  @command="(command) => handleRowCommand(command, defect)"
                  trigger="click"
                  @click.stop
                >
                  <el-button 
                    type="text" 
                    :icon="ArrowDown" 
                    size="small"
                    class="action-trigger"
                  />
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="view">
                        <el-icon><View /></el-icon>
                        查看详情
                      </el-dropdown-item>
                      <el-dropdown-item command="edit" v-if="canUpdate">
                        <el-icon><Edit /></el-icon>
                        编辑
                      </el-dropdown-item>
                      <el-dropdown-item command="assign">
                        <el-icon><User /></el-icon>
                        分配
                      </el-dropdown-item>
                      <el-dropdown-item command="status">
                        <el-icon><Edit /></el-icon>
                        更新状态
                      </el-dropdown-item>
                      <el-dropdown-item command="duplicate" divided>
                        <el-icon><CopyDocument /></el-icon>
                        复制
                      </el-dropdown-item>
                      <el-dropdown-item 
                        command="delete" 
                        divided 
                        class="danger-item"
                        v-if="canDelete"
                      >
                        <el-icon><Delete /></el-icon>
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
            
            <!-- 卡片内容 -->
            <div class="card-content-modern">
              <h3 class="defect-title" :title="defect.title">
                {{ defect.title }}
              </h3>
              
              <p class="defect-description" v-if="defect.description">
                {{ defect.description.length > 100 ? defect.description.substring(0, 100) + '...' : defect.description }}
              </p>
              
              <!-- 标签 -->
              <div v-if="defect.tags && defect.tags.length > 0" class="defect-tags-modern">
                <el-tag 
                  v-for="tag in defect.tags.slice(0, 3)" 
                  :key="tag"
                  size="small"
                  type="info"
                  class="tag-modern"
                >
                  {{ tag }}
                </el-tag>
                <span v-if="defect.tags.length > 3" class="more-tags">
                  +{{ defect.tags.length - 3 }}
                </span>
              </div>
            </div>
            
            <!-- 卡片状态栏 -->
            <div class="card-status-bar">
              <div class="status-info">
                <el-tag 
                  :type="getStatusTagType(defect.status)"
                  size="small"
                  class="status-tag"
                >
                  {{ getStatusText(defect.status) }}
                </el-tag>
                
                <el-tag 
                  :type="getSeverityTagType(defect.severity)"
                  size="small"
                  class="severity-tag"
                >
                  {{ getSeverityText(defect.severity) }}
                </el-tag>
              </div>
              
              <div class="time-info">
                <span class="created-time">
                  {{ formatDateTime(defect.created_at) }}
                </span>
              </div>
            </div>
            
            <!-- 卡片底部 -->
            <div class="card-footer-modern">
              <div class="assignee-info">
                <UserDisplay
                  v-if="defect.assignee_name"
                  :name="defect.assignee_name"
                  :avatar="defect.assignee_avatar"
                  :avatar-size="24"
                  :compact="true"
                  :show-role="false"
                  :show-department_name="false"
                />
                <span v-else class="no-assignee">未分配</span>
              </div>
              
              <div class="project-info" v-if="defect.project_name">
                <span class="project-name">{{ defect.project_name }}</span>
              </div>
            </div>
            
            <!-- 逾期提醒 -->
            <div v-if="isOverdue(defect.due_date)" class="overdue-indicator">
              <el-icon><Warning /></el-icon>
              <span>已逾期</span>
            </div>
          </div>
        </transition-group>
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
  Delete,
  Search,
  Folder,
  MoreFilled
} from '@element-plus/icons-vue';
import UserDisplay from '@/components/common/UserDisplay.vue';
import type { 
  Defect, 
  DefectStatus, 
  DefectPriority, 
  DefectSeverity, 
  DefectType 
} from '@/types';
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
const quickFilter = ref('all');
const searchKeyword = ref('');

// 使用统一的常量和函数
const getStatusText = getDefectStatusLabel;
const getPriorityText = getDefectPriorityLabel;
const getSeverityText = getDefectSeverityLabel;
const getTypeText = getDefectTypeLabel;
const getStatusTagType = getDefectStatusTagType;
const getPriorityTagType = getDefectPriorityTagType;
const getSeverityTagType = getDefectSeverityTagType;

// 注意：头像颜色生成函数已移至 @/utils/userDisplayUtils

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

// 格式化相对时间
const formatRelativeTime = (dateTime: string) => {
  if (!dateTime) return '-';
  const now = new Date();
  const date = new Date(dateTime);
  const diff = now.getTime() - date.getTime();
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 60) {
    return `${minutes}分钟前`;
  } else if (hours < 24) {
    return `${hours}小时前`;
  } else if (days < 30) {
    return `${days}天前`;
  } else {
    return date.toLocaleDateString('zh-CN');
  }
};

// 筛选后的缺陷列表
const filteredDefects = computed(() => {
  let result = props.defects;
  
  // 快速筛选
  if (quickFilter.value !== 'all') {
    switch (quickFilter.value) {
      case 'mine':
        // TODO: 需要当前用户信息来筛选
        break;
      case 'open':
        result = result.filter(d => ['new', 'open', 'assigned', 'in_progress'].includes(d.status));
        break;
      case 'high':
        result = result.filter(d => ['high', 'critical'].includes(d.priority));
        break;
      case 'overdue':
        result = result.filter(d => isOverdue(d.due_date));
        break;
    }
  }
  
  // 关键词搜索
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.toLowerCase();
    result = result.filter(d => 
      d.title.toLowerCase().includes(keyword) ||
      d.description?.toLowerCase().includes(keyword) ||
      d.id.toString().includes(keyword)
    );
  }
  
  return result;
});

// 获取行类名
const getRowClassName = ({ row }: { row: Defect }): string => {
  const classes: string[] = [];
  
  if (isOverdue(row.due_date)) {
    classes.push('row-overdue');
  }
  
  if (row.priority === 'high' || row.priority === 'critical') {
    classes.push('row-high-priority');
  }
  
  return classes.join(' ');
};

// 处理行点击
const handleRowClick = (row: Defect) => {
  emit('view', row);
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

// 卡片点击处理
const handleCardClick = (defect: Defect) => {
  emit('view', defect);
};

// 快速筛选处理
const handleQuickFilter = (value: string) => {
  // TODO: 实现快速筛选逻辑
  console.log('Quick filter:', value);
};

// 搜索处理
const handleSearch = (keyword: string) => {
  // TODO: 实现搜索逻辑
  console.log('Search keyword:', keyword);
};
</script>

<style scoped lang="less">
@import '@/styles/defects/defect-list.less';
</style>