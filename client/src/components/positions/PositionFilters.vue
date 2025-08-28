<template>
  <el-card class="position-filters">
    <template #header>
      <div class="card-header">
        <span>筛选条件</span>
        <div class="header-actions">
          <el-button 
            type="primary" 
            :icon="Plus" 
            @click="handleCreate"
          >
            新增职位
          </el-button>
        </div>
      </div>
    </template>
    
    <el-form :model="filterForm" label-position="top">
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-form-item label="职位名称">
            <el-input
              v-model="searchQuery"
              placeholder="搜索职位名称"
              :prefix-icon="Search"
              clearable
            />
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-form-item label="所属部门">
            <el-select
              v-model="departmentFilter"
              placeholder="选择部门"
              clearable
              class="position-select"
            >
              <el-option
                v-for="dept in departments"
                :key="dept.value"
                :label="dept.label"
                :value="dept.value"
              >
                <div class="option-item">
                  <el-icon><OfficeBuilding /></el-icon>
                  <span>{{ dept.label }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-form-item label="职位级别">
            <el-select
              v-model="levelFilter"
              placeholder="选择级别"
              clearable
              class="position-select"
            >
              <el-option
                v-for="level in levels"
                :key="level.value"
                :label="level.label"
                :value="level.value"
              >
                <div class="option-item">
                  <el-icon><Star /></el-icon>
                  <span>{{ level.label }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-form-item label="状态">
            <el-select
              v-model="statusFilter"
              placeholder="选择状态"
              clearable
              class="position-select"
            >
              <el-option label="启用" value="active">
                <div class="option-item">
                  <el-icon color="#67C23A"><CircleCheck /></el-icon>
                  <span>启用</span>
                </div>
              </el-option>
              <el-option label="禁用" value="inactive">
                <div class="option-item">
                  <el-icon color="#F56C6C"><CircleClose /></el-icon>
                  <span>禁用</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-form-item label=" ">
            <div class="filter-actions">
              <el-button 
                :icon="Refresh" 
                @click="handleRefresh" 
                :loading="loading"
              >
                刷新
              </el-button>
              <el-button :icon="RefreshRight" @click="handleReset">
                重置
              </el-button>
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue';
import { 
  Refresh, 
  RefreshRight,
  Plus,
  Search,
  OfficeBuilding,
  Star,
  CircleCheck,
  CircleClose
} from '@element-plus/icons-vue';
import { DEPARTMENTS, POSITION_LEVELS } from '@/types/position';
import type { PositionSearchParams } from '@/types/position';

interface Props {
  loading?: boolean;
}

interface Emits {
  search: [params: PositionSearchParams];
  create: [];
  refresh: [];
  reset: [];
}

defineProps<Props>();
const emit = defineEmits<Emits>();

// 筛选表单
const filterForm = reactive<PositionSearchParams>({
  name: '',
  department: '',
  level: '',
  status: ''
});

// 筛选条件
const searchQuery = ref('');
const departmentFilter = ref('');
const levelFilter = ref('');
const statusFilter = ref('');

// 选项数据
const departments = DEPARTMENTS;
const levels = POSITION_LEVELS;

// 防抖搜索
let searchTimeout: number;
const debouncedSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    triggerSearch();
  }, 300);
};

// 立即搜索
const immediateSearch = () => {
  clearTimeout(searchTimeout);
  triggerSearch();
};

// 触发搜索
const triggerSearch = () => {
  const params: PositionSearchParams = {
    name: searchQuery.value,
    department: departmentFilter.value,
    level: levelFilter.value,
    status: statusFilter.value
  };
  
  // 同步更新表单对象
  Object.assign(filterForm, params);
  
  emit('search', params);
};

// 处理创建
const handleCreate = () => {
  emit('create');
};

// 处理刷新
const handleRefresh = () => {
  emit('refresh');
};

// 处理重置
const handleReset = () => {
  searchQuery.value = '';
  departmentFilter.value = '';
  levelFilter.value = '';
  statusFilter.value = '';
  
  Object.assign(filterForm, {
    name: '',
    department_name: '',
    level: '',
    status: ''
  });
  
  emit('reset');
};

// 监听搜索查询变化（防抖）
watch(searchQuery, () => {
  filterForm.name = searchQuery.value;
  debouncedSearch();
});

// 监听部门筛选变化（立即触发）
watch(departmentFilter, (newVal, oldVal) => {
  filterForm.department = newVal;
  if (newVal !== oldVal) {
    immediateSearch();
  }
});

// 监听级别筛选变化（立即触发）
watch(levelFilter, (newVal, oldVal) => {
  filterForm.level = newVal;
  if (newVal !== oldVal) {
    immediateSearch();
  }
});

// 监听状态筛选变化（立即触发）
watch(statusFilter, (newVal, oldVal) => {
  filterForm.status = newVal;
  if (newVal !== oldVal) {
    immediateSearch();
  }
});
</script>

<style scoped lang="less">
@import '@/styles/positions/position-common.less';
@import '@/styles/positions/PositionFilters.less';
</style>