<template>
  <el-card class="position-list">
    <template #header>
      <div class="card-header">
        <span>职位列表</span>
        <div class="header-info">
          <span class="total-count">共 {{ pagination.total }} 个职位</span>
        </div>
      </div>
    </template>
    
    <div class="table-container">
      <el-table
        :data="positions"
        v-loading="loading"
        stripe
        border
        class="position-table"
        :header-cell-class="'table-header-cell'"
      >
        <el-table-column prop="name" label="职位名称" min-width="120">
          <template #default="{ row }">
            <div class="position-name">
              <el-icon class="position-icon"><Briefcase /></el-icon>
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="code" label="职位编码" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.code" size="small" type="info">{{ row.code }}</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="department" label="所属部门" width="120">
          <template #default="{ row }">
            <div class="department-info" v-if="row.department">
              <el-icon><OfficeBuilding /></el-icon>
              <span>{{ getDepartmentLabel(row.department) }}</span>
            </div>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="level" label="职位级别" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.level" :type="getLevelTagType(row.level)" size="small">
              {{ getLevelLabel(row.level) }}
            </el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="department_name" label="所属组织" width="120">
          <template #default="{ row }">
            <div class="organization-info" v-if="row.department_name">
              <el-icon><OfficeBuilding /></el-icon>
              <span>{{ row.department_name }}</span>
            </div>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="description" label="职位描述" min-width="200">
          <template #default="{ row }">
            <div class="description-text">
              {{ row.description || '-' }}
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="user_count" label="用户数量" width="100">
          <template #default="{ row }">
            <div class="user-count-info">
              <el-icon><User /></el-icon>
              <span>{{ row.user_count || 0 }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="is_active" label="状态" width="80">
          <template #default="{ row }">
            <el-tag 
              :type="row.is_active ? 'success' : 'danger'"
              size="small"
            >
              {{ row.is_active ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="{ row }">
            <div class="time-info">
              <el-icon><Clock /></el-icon>
              <span>{{ formatDate(row.created_at) }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button
                type="primary"
                size="small"
                :icon="Edit"
                @click="handleEdit(row)"
                link
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="handleDelete(row)"
                link
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>
    
    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="pagination.current"
        v-model:page-size="pagination.size"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue';
import { 
  Edit, 
  Delete, 
  Briefcase,
  OfficeBuilding,
  Clock,
  User
} from '@element-plus/icons-vue';
import { DEPARTMENTS, POSITION_LEVELS } from '@/types/position';
import type { Position } from '@/types/position';
import { formatDate } from '@/utils/date';

interface Props {
  positions: Position[];
  loading?: boolean;
  pagination: {
    current: number;
    size: number;
    total: number;
  };
}

interface Emits {
  edit: [position: Position];
  delete: [position: Position];
  pageChange: [page: number];
  sizeChange: [size: number];
}

const props = withDefaults(defineProps<Props>(), {
  positions: () => [],
  loading: false
});
const emit = defineEmits<Emits>();

// 获取部门标签
const getDepartmentLabel = (value: string) => {
  const dept = DEPARTMENTS.find(d => d.value === value);
  return dept ? dept.label : value;
};

// 获取级别标签
const getLevelLabel = (value: string) => {
  const level = POSITION_LEVELS.find(l => l.value === value);
  return level ? level.label : value;
};

// 获取级别标签类型
const getLevelTagType = (level: string) => {
  const typeMap: Record<string, string> = {
    'junior': '',
    'middle': 'success',
    'senior': 'warning',
    'expert': 'danger',
    'supervisor': 'info',
    'manager': 'warning',
    'director': 'danger'
  };
  return typeMap[level] || '';
};

// 处理编辑
const handleEdit = (position: Position) => {
  emit('edit', position);
};

// 处理删除
const handleDelete = (position: Position) => {
  emit('delete', position);
};

// 处理分页变化
const handlePageChange = (page: number) => {
  emit('pageChange', page);
};

// 处理每页大小变化
const handleSizeChange = (size: number) => {
  emit('sizeChange', size);
};
</script>

<style scoped lang="less">
@import '@/styles/positions/position-common.less';
@import '@/styles/positions/PositionList.less';
</style>