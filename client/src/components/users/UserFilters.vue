<template>
  <el-card class="user-filters">
    <template #header>
      <div class="card-header">
        <span>筛选条件</span>
        <div class="header-actions">
          <el-button 
            type="primary" 
            :icon="Plus" 
            @click="handleCreate"
          >
            新增用户
          </el-button>
        </div>
      </div>
    </template>
    
    <el-form :model="filterForm" label-position="top">
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12" :md="4" :lg="4" :xl="4">
          <el-form-item label="搜索用户">
            <el-input
              v-model="searchQuery"
              placeholder="搜索用户名、姓名或邮箱"
              :prefix-icon="Search"
              clearable
            />
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="4" :lg="4" :xl="4">
          <el-form-item label="角色筛选">
            <el-select
              v-model="roleFilter"
              placeholder="选择角色"
              clearable
              style="width: 100%"
            >
              <el-option label="超级管理员" value="super_admin">
                <div class="option-item">
                  <el-icon><UserFilled /></el-icon>
                  <span>超级管理员</span>
                </div>
              </el-option>
              <el-option label="管理员" value="admin">
                <div class="option-item">
                  <el-icon><UserFilled /></el-icon>
                  <span>管理员</span>
                </div>
              </el-option>
              <el-option label="项目经理" value="manager">
                <div class="option-item">
                  <el-icon><User /></el-icon>
                  <span>项目经理</span>
                </div>
              </el-option>
              <el-option label="成员" value="member">
                <div class="option-item">
                  <el-icon><Avatar /></el-icon>
                  <span>成员</span>
                </div>
              </el-option>
              <el-option label="用户" value="user">
                <div class="option-item">
                  <el-icon><User /></el-icon>
                  <span>用户</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="4" :lg="4" :xl="4">
          <el-form-item label="状态筛选">
            <el-select
              v-model="statusFilter"
              placeholder="选择状态"
              clearable
              style="width: 100%"
            >
              <el-option label="活跃" value="active">
                <div class="option-item">
                  <el-icon color="#67C23A"><CircleCheck /></el-icon>
                  <span>活跃</span>
                </div>
              </el-option>
              <el-option label="非活跃" value="inactive">
                <div class="option-item">
                  <el-icon color="#F56C6C"><CircleClose /></el-icon>
                  <span>非活跃</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="4" :lg="4" :xl="4">
          <el-form-item label="组织筛选">
            <el-select
              v-model="organizationFilter"
              placeholder="选择组织"
              clearable
              style="width: 100%"
            >
              <el-option
                v-if="props.organizations && props.organizations.length > 0"
                v-for="org in props.organizations"
                :key="org.id"
                :label="org.name"
                :value="org.id"
              >
                <div class="option-item">
                  <el-icon><OfficeBuilding /></el-icon>
                  <span>{{ org.name }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="4" :lg="4" :xl="4">
          <el-form-item label="职位筛选">
            <el-select
              v-model="positionFilter"
              placeholder="选择职位"
              clearable
              filterable
              style="width: 100%"
            >
              <el-option
                v-for="position in allPositions"
                v-if="allPositions && allPositions.length > 0"
                :key="position"
                :label="position"
                :value="position"
              >
                <div class="option-item">
                  <el-icon v-if="position && position.includes('经理')">
                    <UserFilled />
                  </el-icon>
                  <el-icon v-else-if="position && position.includes('产品')">
                    <Avatar />
                  </el-icon>
                  <el-icon v-else>
                    <User />
                  </el-icon>
                  <span>{{ position }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        
        <el-col :xs="24" :sm="12" :md="8" :lg="8" :xl="8">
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
import { ref, watch, reactive, nextTick, computed, onMounted, withDefaults } from 'vue';
import { 
  Refresh, 
  RefreshRight,
  Plus,
  User, 
  UserFilled, 
  Avatar, 
  CircleCheck, 
  CircleClose, 
  OfficeBuilding,
  Search 
} from '@element-plus/icons-vue';
import { 
  allPositions, 
  loadPositionsFromAPI
} from '@/utils/positionUtils';

// 简化的组织类型，用于筛选功能
interface SimpleOrganization {
  id: string | number;
  name: string;
}

interface Props {
  organizations?: SimpleOrganization[];
  loading?: boolean;
}

interface Emits {
  search: [params: {
    searchQuery: string;
    roleFilter: string;
    statusFilter: string;
    organizationFilter: string;
    positionFilter: string;
  }];
  reset: [];
  create: [];
  refresh: [];
}

const props = withDefaults(defineProps<Props>(), {
  organizations: () => [],
  loading: false
});
const emit = defineEmits<Emits>();

const searchQuery = ref('');
const roleFilter = ref('');
const statusFilter = ref('');
const organizationFilter = ref('');
const positionFilter = ref('');

// 注意：已移除自定义职位相关功能

// 表单数据对象
const filterForm = reactive({
  searchQuery: '',
  roleFilter: '',
  statusFilter: '',
  organizationFilter: '',
  positionFilter: ''
});

// 防抖定时器
let searchTimer: number | null = null;

const emitSearch = () => {
  console.log('[UserFilters] 发送筛选事件，参数:', {
    searchQuery: searchQuery.value,
    roleFilter: roleFilter.value,
    statusFilter: statusFilter.value,
    organizationFilter: organizationFilter.value,
    positionFilter: positionFilter.value,
  });
  emit('search', {
    searchQuery: searchQuery.value,
    roleFilter: roleFilter.value,
    statusFilter: statusFilter.value,
    organizationFilter: organizationFilter.value,
    positionFilter: positionFilter.value,
  });
};

const handleSearch = () => {
  // 清除防抖定时器
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  emitSearch();
};

const handleReset = () => {
  // 清除防抖定时器
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  
  searchQuery.value = '';
  roleFilter.value = '';
  statusFilter.value = '';
  organizationFilter.value = '';
  positionFilter.value = '';
  
  // 同步更新表单对象
  filterForm.searchQuery = '';
  filterForm.roleFilter = '';
  filterForm.statusFilter = '';
  filterForm.organizationFilter = '';
  filterForm.positionFilter = '';
  
  emit('reset');
};

const handleCreate = () => {
  emit('create');
};

const handleRefresh = () => {
  emit('refresh');
};

// 重置筛选器的方法，供父组件调用
const resetFilters = () => {
  handleReset();
};

// 组件挂载时加载职位数据
onMounted(async () => {
  await loadPositionsFromAPI()
})

// 暴露方法给父组件
defineExpose({
  resetFilters
});

// 防抖搜索函数 - 仅用于搜索输入
const debouncedSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  
  searchTimer = setTimeout(() => {
    emitSearch();
  }, 300); // 300ms 防抖延迟
};

// 立即搜索函数 - 用于其他筛选条件
const immediateSearch = () => {
  // 清除可能存在的搜索防抖定时器
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  emitSearch();
};

// 监听搜索关键词变化（使用防抖）
watch(searchQuery, (newVal, oldVal) => {
  // 同步更新表单对象
  filterForm.searchQuery = newVal;
  
  // 只有当搜索关键词真正改变时才触发防抖搜索
  if (newVal !== oldVal) {
    debouncedSearch();
  }
});

// 监听角色筛选变化（立即触发）
watch(roleFilter, (newVal, oldVal) => {
  // 同步更新表单对象
  filterForm.roleFilter = newVal;
  
  // 只有当值真正改变时才触发搜索
  if (newVal !== oldVal) {
    immediateSearch();
  }
});

// 监听状态筛选变化（立即触发）
watch(statusFilter, (newVal, oldVal) => {
  // 同步更新表单对象
  filterForm.statusFilter = newVal;
  
  // 只有当值真正改变时才触发搜索
  if (newVal !== oldVal) {
    immediateSearch();
  }
});

// 监听组织筛选变化（立即触发）
watch(organizationFilter, (newVal, oldVal) => {
  // 同步更新表单对象
  filterForm.organizationFilter = newVal;
  
  // 只有当值真正改变时才触发搜索
  if (newVal !== oldVal) {
    immediateSearch();
  }
});

// 监听职位筛选变化（立即触发）
watch(positionFilter, (newVal, oldVal) => {
  // 同步更新表单对象
  filterForm.positionFilter = newVal;
  
  // 只有当值真正改变时才触发搜索
  if (newVal !== oldVal) {
    immediateSearch();
  }
});
</script>

<style scoped lang="less">
@import '@/styles/users/UserFilters.less';
</style>