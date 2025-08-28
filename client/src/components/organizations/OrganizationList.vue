<template>
  <div class="organization-list">
    <div class="list-header">
      <h3 class="list-title">组织列表</h3>
      <div class="list-actions">
        <el-button
          type="primary"
          size="default"
          @click="handleAdd"
          v-if="canCreate"
        >
          <el-icon><Plus /></el-icon>
          新增组织
        </el-button>
        <el-button
          size="default"
          @click="handleRefresh"
        >
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
        <el-dropdown @command="handleBatchAction" v-if="selectedRows.length > 0">
          <el-button size="default">
            批量操作
            <el-icon><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="enable" v-if="canUpdate">
                <el-icon><Check /></el-icon>
                启用
              </el-dropdown-item>
              <el-dropdown-item command="disable" v-if="canUpdate">
                <el-icon><Close /></el-icon>
                禁用
              </el-dropdown-item>
              <el-dropdown-item command="delete" divided v-if="canDelete">
                <el-icon><Delete /></el-icon>
                删除
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
    
    <div class="list-content">
      <div class="table-with-actions">
        <div class="table-container" :style="{ width: tableContainerWidth + 'px' }">
          <el-table
            :data="paginatedData"
            v-loading="loading"
            @selection-change="handleSelectionChange"
            @sort-change="handleSortChange"
            :row-style="{ height: '60px' }"
            :cell-style="{ padding: '16px 8px' }"
            stripe
            border
            class="main-table"
            :show-overflow-tooltip="false"
          >
        <el-table-column
          type="selection"
          width="50"
          v-if="canUpdate || canDelete"
        />
        
        <el-table-column
          prop="name"
          label="组织名称"
          sortable="custom"
          min-width="80"
          width="200"
          :show-overflow-tooltip="true"
        >
          <template #default="{ row }">
            <div class="org-name-cell">
              <el-icon class="org-icon" :class="row.type">
                <component :is="getOrgIcon(row.type)" />
              </el-icon>
              <span class="org-name">{{ row.name }}</span>
              <el-tag
                v-if="row.isRoot"
                type="primary"
                size="default"
                class="root-tag"
              >
                根组织
              </el-tag>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="code"
          label="组织编码"
          sortable="custom"
          width="120"
        >
          <template #default="{ row }">
            <el-text class="org-code">{{ row.code }}</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="type"
          label="组织类型"
          width="90"
          align="center"
        >
          <template #default="{ row }">
            <el-tag :class="`type-tag ${row.type}`" size="small">
              {{ getTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="parentName"
          label="上级组织"
          min-width="120"
          max-width="200"
          align="center"
          sortable="custom"
          :show-overflow-tooltip="true"
        >
          <template #default="{ row }">
            <span v-if="row.parentName">{{ row.parentName }}</span>
            <el-text type="info" v-else>无</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="managerName"
          label="当前责任人"
          width="100"
          align="center"
        >
          <template #default="{ row }">
            <span v-if="row.managerName">{{ row.managerName }}</span>
            <el-text type="info" v-else>未设置</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="memberCount"
          label="成员数量"
          width="90"
          align="center"
        >
          <template #default="{ row }">
            <el-badge
              :value="row.memberCount || 0"
              :max="99"
              class="member-badge"
            >
              <el-icon><User /></el-icon>
            </el-badge>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="childCount"
          label="子组织"
          width="70"
          align="center"
        >
          <template #default="{ row }">
            <span>{{ row.childCount || 0 }}</span>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="address"
          label="地址"
          width="120"
          align="center"
          :show-overflow-tooltip="true"
        >
          <template #default="{ row }">
            <span v-if="row.address">{{ row.address }}</span>
            <el-text type="info" v-else>-</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="phone"
          label="电话"
          width="125"
          align="center"
          :show-overflow-tooltip="true"
        >
          <template #default="{ row }">
            <span v-if="row.phone">{{ row.phone }}</span>
            <el-text type="info" v-else>-</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="email"
          label="邮箱"
          width="160"
          align="center"
          :show-overflow-tooltip="true"
        >
          <template #default="{ row }">
            <span v-if="row.email">{{ row.email }}</span>
            <el-text type="info" v-else>-</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="status"
          label="状态"
          width="90"
          align="center"
        >
          <template #default="{ row }">
            <el-tag
              :class="`status-tag ${row.status}`"
              size="small"
            >
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="sort"
          label="排序"
          width="90"
          align="center"
          sortable="custom"
        />
        
        <el-table-column
          prop="created_at"
          label="创建时间"
          width="140"
          align="center"
          sortable="custom"
        >
          <template #default="{ row }">
            <el-text size="small">{{ formatDate(row.created_at) }}</el-text>
          </template>
        </el-table-column>
        
        <el-table-column
          prop="description"
          label="描述"
          width="150"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span v-if="row.description">{{ row.description }}</span>
            <el-text type="info" v-else>-</el-text>
          </template>
        </el-table-column>
        

      </el-table>
        </div>
        
        <!-- 可拖拽分隔条 -->
        <div 
          class="resize-handle"
          @mousedown="startResize"
          title="拖拽调整表格显示区域"
        >
          <div class="resize-line"></div>
        </div>
        
        <!-- 独立操作区域 -->
        <div class="actions-panel">
          <div class="actions-header">操作</div>
          <div class="actions-list">
            <div 
              v-for="(row, index) in paginatedData" 
              :key="row.id"
              class="action-row"
              :style="{ height: '60px' }"
            >
              <div class="action-buttons">
                <el-button
                  type="primary"
                  size="default"
                  @click="handleView(row)"
                  plain
                >
                  <el-icon><View /></el-icon>
                  <span class="button-text">查看</span>
                </el-button>
                <el-button
                  type="warning"
                  size="default"
                  @click="handleEdit(row)"
                  v-if="canUpdate"
                  plain
                >
                  <el-icon><Edit /></el-icon>
                  <span class="button-text">编辑</span>
                </el-button>
                <el-popconfirm
                  title="确定要删除这个组织吗？"
                  @confirm="handleDelete(row)"
                  v-if="canDelete && !row.isRoot"
                >
                  <template #reference>
                    <el-button
                      type="danger"
                      size="small"
                      plain
                    >
                      <el-icon><Delete /></el-icon>
                      <span class="button-text">删除</span>
                    </el-button>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="list-pagination" v-if="total > limit">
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  Plus, Refresh, ArrowDown, Check, Close, Delete,
  View, Edit, User, OfficeBuilding, Folder, Grid
} from '@element-plus/icons-vue';
import type { Organization } from '@/types';

// Props
interface Props {
  organizations: Organization[];
  loading?: boolean;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  canCreate: true,
  canUpdate: true,
  canDelete: true
});

// Emits
interface Emits {
  add: [];
  edit: [organization: Organization];
  delete: [organization: Organization];
  view: [organization: Organization];
  'view-detail': [organization: Organization];
  refresh: [];
  'batch-action': [action: string, organizations: Organization[]];
  'sort-change': [sortInfo: { prop: string; order: string }];
}

const emit = defineEmits<Emits>();

// 响应式数据
const selectedRows = ref<Organization[]>([]);
const currentPage = ref(1);
const limit = ref(20);
const sortInfo = ref({ prop: '', order: '' });

// 拖拽相关
const tableContainerWidth = ref(800); // 表格容器初始宽度
const isResizing = ref(false);
const startX = ref(0);
const startWidth = ref(800);

// 计算属性
const total = computed(() => props.organizations.length);

const sortedData = computed(() => {
  if (!sortInfo.value.prop) {
    return props.organizations;
  }
  
  const { prop, order } = sortInfo.value;
  const isAsc = order === 'ascending';
  
  return [...props.organizations].sort((a, b) => {
    const aVal = a[prop as keyof Organization];
    const bVal = b[prop as keyof Organization];
    
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return isAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return isAsc ? aVal - bVal : bVal - aVal;
    }
    
    return 0;
  });
});

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * limit.value;
  const end = start + limit.value;
  return sortedData.value.slice(start, end);
});

// 方法
const getOrgIcon = (type: string) => {
  const iconMap = {
    company: OfficeBuilding,
    department_name: Folder,
    team: User,
    group: Grid
  };
  return iconMap[type as keyof typeof iconMap] || OfficeBuilding;
};

const getTypeLabel = (type: string) => {
  const labelMap = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组'
  };
  return labelMap[type as keyof typeof labelMap] || type;
};

const formatDate = (date: string | Date) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const handleAdd = () => {
  emit('add');
};

const handleEdit = (organization: Organization) => {
  emit('edit', organization);
};

const handleDelete = (organization: Organization) => {
  emit('delete', organization);
};

const handleView = (organization: Organization) => {
  emit('view-detail', organization);
};

const handleRefresh = () => {
  emit('refresh');
};

const handleSelectionChange = (selection: Organization[]) => {
  selectedRows.value = selection;
};

const handleBatchAction = (action: string) => {
  emit('batch-action', action, selectedRows.value);
};

const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  sortInfo.value = { prop, order };
  emit('sort-change', { prop, order });
};

const handleSizeChange = (size: number) => {
  limit.value = size;
  currentPage.value = 1;
};

const handleCurrentChange = (page: number) => {
  currentPage.value = page;
};

// 拖拽处理函数
const startResize = (e: MouseEvent) => {
  isResizing.value = true;
  startX.value = e.clientX;
  startWidth.value = tableContainerWidth.value;
  
  document.addEventListener('mousemove', handleResize);
  document.addEventListener('mouseup', stopResize);
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
};

const handleResize = (e: MouseEvent) => {
  if (!isResizing.value) return;
  
  const deltaX = e.clientX - startX.value;
  const newWidth = startWidth.value + deltaX;
  
  // 限制最小和最大宽度（表格容器宽度）
  if (newWidth >= 400 && newWidth <= 1400) {
    tableContainerWidth.value = newWidth;
  }
};

const stopResize = () => {
  isResizing.value = false;
  document.removeEventListener('mousemove', handleResize);
  document.removeEventListener('mouseup', stopResize);
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
};

// 监听数据变化，重置分页
watch(() => props.organizations.length, () => {
  if (currentPage.value > Math.ceil(total.value / limit.value)) {
    currentPage.value = 1;
  }
});

// 暴露方法
defineExpose({
  selectedRows,
  currentPage,
  limit,
  clearSelection: () => {
    selectedRows.value = [];
  }
});
</script>

<style scoped lang="less">
@import '@/styles/organization/organization.less';
@import '@/styles/organization/organization-list.less';
</style>