<template>
  <PermissionGuard :requiredPermissions="['position:read']">
    <div class="positions-page">
    <div class="page-header">
      <h1 class="page-title ellipse-title">职位管理</h1>
      <p class="page-description">管理系统中的职位信息</p>
    </div>
    
    <div class="page-content">
      <!-- 职位筛选器 -->
      <PositionFilters
        :loading="loading"
        @search="handleSearch"
        @create="handleCreate"
        @refresh="handleRefresh"
        @reset="handleReset"
      />
      
      <!-- 职位列表 -->
      <PositionList
        :positions="positions"
        :loading="loading"
        :pagination="pagination"
        @edit="handleEdit"
        @delete="handleDelete"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
    
    <!-- 创建/编辑职位对话框 -->
    <PositionDialog
      v-model:visible="dialogVisible"
      :position="currentPosition"
      :mode="dialogMode"
      @success="handleDialogSuccess"
    />
</div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { positionErrorHandler } from '@/utils/errorHandler';
import PermissionGuard from '@/components/PermissionGuard.vue';
import PositionFilters from '@/components/positions/PositionFilters.vue';
import PositionList from '@/components/positions/PositionList.vue';
import PositionDialog from '@/components/positions/PositionDialog.vue';
import type { Position, PositionSearchParams } from '@/types';
import { positionApi } from '@/api';

// 响应式数据
const loading = ref(false);
const positions = ref<Position[]>([]);
const dialogVisible = ref(false);
const dialogMode = ref<'create' | 'edit'>('create');
const currentPosition = ref<Position | null>(null);

// 分页信息
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
});

// 搜索参数
const searchParams = reactive<PositionSearchParams>({
  name: '',
  department: '',
  level: '',
  status: ''
});

// 获取职位列表
const fetchPositions = async () => {
  try {
    loading.value = true;
    const response = await positionApi.getPositions({
      ...searchParams,
      page: pagination.current,
      limit: pagination.size
    });
    
    // 确保positions始终是数组，并添加字段映射以保持兼容性
    const records = response.data?.records || [];
    positions.value = records.map((position: any) => ({
      ...position,
      // 添加兼容性字段映射
      status: position.is_active ? 'active' : 'inactive',
      created_at: position.created_at,
      updated_at: position.updated_at
    }));
    pagination.total = response.data?.total || 0;
  } catch (error) {
    console.error('获取职位列表失败:', error);
    ElMessage.error(positionErrorHandler.list.getErrorMessage(error));
    // 错误时确保positions为空数组
    positions.value = [];
    pagination.total = 0;
  } finally {
    loading.value = false;
  }
};

// 搜索处理
const handleSearch = (params: PositionSearchParams) => {
  Object.assign(searchParams, params);
  pagination.current = 1;
  fetchPositions();
};

// 创建职位
const handleCreate = () => {
  currentPosition.value = null;
  dialogMode.value = 'create';
  dialogVisible.value = true;
};

// 编辑职位
const handleEdit = (position: Position) => {
  currentPosition.value = { ...position };
  dialogMode.value = 'edit';
  dialogVisible.value = true;
};

// 删除职位
const handleDelete = async (position: Position) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除职位 "${position.name}" 吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    await positionApi.deletePosition(position.id);
    ElMessage.success('删除成功');
    fetchPositions();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除职位失败:', error);
      ElMessage.error(positionErrorHandler.delete.getErrorMessage(error));
    }
  }
};

// 刷新
const handleRefresh = () => {
  fetchPositions();
};

// 重置
const handleReset = () => {
  Object.assign(searchParams, {
    name: '',
    department_name: '',
    level: '',
    status: ''
  });
  pagination.current = 1;
  fetchPositions();
};

// 分页处理
const handlePageChange = (page: number) => {
  pagination.current = page;
  fetchPositions();
};

const handleSizeChange = (size: number) => {
  pagination.size = size;
  pagination.current = 1;
  fetchPositions();
};

// 对话框成功处理
const handleDialogSuccess = () => {
  dialogVisible.value = false;
  fetchPositions();
};

// 初始化
onMounted(() => {
  fetchPositions();
});
</script>

<style scoped lang="less">
@import '@/styles/positions/Positions.less';
</style>
```

```
// 职位搜索参数
export interface PositionSearchParams {
  name?: string;                   // 职位名称
  department?: string;             // 部门
  level?: string;                  // 级别
  status?: string;                 // 状态
  page?: number;                   // 页码
  size?: number;                   // 每页数量
}

// 职位信息
export interface Position {
  id: number;                      // 职位ID
  name: string;                    // 职位名称
  department_name: string;              // 部门
  level: string;                   // 级别
  status: string;                  // 状态
  description: string;             // 描述
  created_at: string;               // 创建时间
  updated_at: string;               // 更新时间
}
