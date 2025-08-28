<template>
  <el-dialog
    v-model="showDialog"
    width="900px"
    @close="handleClose"
    class="organization-detail-dialog"
  >
    <template #header>
      <div class="dialog-header">
        <el-icon class="header-icon"><OfficeBuilding /></el-icon>
        <span class="header-title">组织详情</span>
      </div>
    </template>

    <div v-if="organization" class="organization-detail">
      <!-- 组织基本信息卡片 -->
      <el-card class="org-info-card" shadow="hover">
        <div class="org-profile">
          <div class="icon-section">
            <el-icon :size="80" class="org-icon" :class="organization?.type">
              <component :is="getOrgIcon(organization?.type)" />
            </el-icon>
          </div>
          <div class="info-section">
            <h2 class="org-name">
              <el-icon><OfficeBuilding /></el-icon>
              {{ organization?.name }}
              <el-tag v-if="isRootOrganization" type="danger" size="default" class="root-tag">
                根组织
              </el-tag>
            </h2>
            <p class="org-code" v-if="organization.code">
              <el-icon><Key /></el-icon>
              {{ organization.code }}
            </p>
            <div class="org-tags">
              <el-tag 
                :type="getTypeTagType(organization.type)" 
                size="large"
                class="type-tag"
              >
                <el-icon><OfficeBuilding /></el-icon>
                {{ getTypeText(organization.type) }}
              </el-tag>
              <el-tag 
                :type="getStatusTagType(organization.status)" 
                size="large"
                class="status-tag"
              >
                <el-icon v-if="organization.status === 'active'">
                  <CircleCheck />
                </el-icon>
                <el-icon v-else><CircleClose /></el-icon>
                {{ getStatusText(organization.status) }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 详细信息卡片 -->
      <el-card class="org-details-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <el-icon><InfoFilled /></el-icon>
            <span>详细信息</span>
          </div>
        </template>
        
        <el-row :gutter="24">
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><User /></el-icon>
                当前责任人
              </div>
              <div class="detail-value">{{ organization.manager || '未选择' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><OfficeBuilding /></el-icon>
                上级组织
              </div>
              <div class="detail-value">{{ getParentOrgName() || '无' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><User /></el-icon>
                成员数量
              </div>
              <div class="detail-value">{{ organization.memberCount || 0 }} 人</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Phone /></el-icon>
                联系电话
              </div>
              <div class="detail-value">{{ organization.phone || '未填写' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Location /></el-icon>
                办公地址
              </div>
              <div class="detail-value">{{ organization.address || '未填写' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Calendar /></el-icon>
                创建时间
              </div>
              <div class="detail-value">{{ formatDate(organization.created_at) }}</div>
            </div>
          </el-col>
          <el-col :span="24" v-if="organization.description">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Document /></el-icon>
                组织描述
              </div>
              <div class="detail-value description">{{ organization.description }}</div>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 子组织列表卡片 -->
      <el-card class="children-card" shadow="hover" v-if="childrenOrganizations.length > 0">
        <template #header>
          <div class="card-header">
            <el-icon><Folder /></el-icon>
            <span>下级组织 ({{ childrenOrganizations.length }})</span>
          </div>
        </template>
        
        <div class="children-list">
          <div 
            v-for="child in childrenOrganizations" 
            :key="child.id"
            class="child-icon-container"
            @click="viewChildOrganization(child)"
          >
            <div class="child-icon">
              <el-icon :class="child.type">
                <component :is="getOrgIcon(child.type)" />
              </el-icon>
            </div>
            <div class="child-info">
              <div class="child-name">{{ child.name }}</div>
              <div class="child-type">{{ getTypeText(child.type) }}</div>
            </div>
            <div class="child-status">
              <el-tag :type="getStatusTagType(child.status)" size="small">
                {{ getStatusText(child.status) }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleEdit" type="primary" size="large" v-if="canEdit">
          <el-icon><Edit /></el-icon>
          编辑
        </el-button>
        <el-button @click="handleClose" size="large">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { 
  OfficeBuilding, 
  User, 
  Phone, 
  Location,
  Calendar, 
  CircleCheck, 
  CircleClose, 
  InfoFilled, 
  Close,
  Edit,
  Key,
  Grid,
  Folder,
  Document
} from '@element-plus/icons-vue';
import type { Organization } from '@/types';
import { formatDate as formatDateTime } from '@/utils/date';

interface Props {
  show: boolean;
  organization: Organization | null;
  organizations?: Organization[];
  canEdit?: boolean;
}

interface Emits {
  'update:show': [value: boolean];
  'edit': [organization: Organization];
  'view-child': [organization: Organization];
}

const props = withDefaults(defineProps<Props>(), {
  organizations: () => [],
  canEdit: true
});
const emit = defineEmits<Emits>();

const showDialog = ref(false);

// 监听props变化
watch(() => props.show, (val) => {
  showDialog.value = val;
});

// 监听showDialog变化，实现双向绑定
watch(showDialog, (val) => {
  if (val !== props.show) {
    emit('update:show', val);
  }
});

// 计算子组织列表
const childrenOrganizations = computed(() => {
  if (!props.organization || !props.organizations) return [];
  return props.organizations.filter(org => org.parentId === props.organization?.id);
});

// 判断是否为根组织
const isRootOrganization = computed(() => {
  return !props.organization?.parentId;
});

const handleClose = () => {
  showDialog.value = false;
  emit('update:show', false);
};

const handleEdit = () => {
  if (props.organization) {
    emit('edit', props.organization);
  }
};

const viewChildOrganization = (child: Organization) => {
  emit('view-child', child);
};

const getOrgIcon = (type: string) => {
  const iconMap = {
    company: OfficeBuilding,
    department_name: Folder,
    team: User,
    group: Grid
  };
  return iconMap[type as keyof typeof iconMap] || OfficeBuilding;
};

const getTypeText = (type: string) => {
  const textMap = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组'
  };
  return textMap[type as keyof typeof textMap] || type;
};

const getTypeTagType = (type: string) => {
  const typeMap = {
    company: 'danger',
    department_name: 'warning',
    team: 'success',
    group: 'primary'
  };
  return typeMap[type as keyof typeof typeMap] || 'info';
};

const getStatusTagType = (status: string) => {
  return status === 'active' ? 'success' : 'info';
};

const getStatusText = (status: string) => {
  const statusMap = {
    active: '活跃',
    inactive: '非活跃',
    pending: '待激活'
  };
  return statusMap[status as keyof typeof statusMap] || status;
};

const getParentOrgName = () => {
  if (!props.organization?.parentId || !props.organizations) return null;
  const parent = props.organizations.find(org => org.id === props.organization?.parentId);
  return parent?.name;
};

const formatDate = (date: string | undefined) => {
  if (!date) return '未知';
  return formatDateTime(date, 'YYYY-MM-DD HH:mm:ss');
};
</script>

<style scoped lang="less">
// 对话框样式
.organization-detail-dialog {
  :deep(.el-dialog) {
    border-radius: 12px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  }

  :deep(.el-dialog__header) {
    padding: 24px 24px 0;
    border-bottom: none;
  }

  :deep(.el-dialog__body) {
    padding: 24px;
  }

  :deep(.el-dialog__footer) {
    padding: 0 24px 24px;
    border-top: none;
  }
}

// 对话框头部
.dialog-header {
  display: flex;
  align-items: center;
  gap: 12px;

  .header-icon {
    color: #409eff;
    font-size: 24px;
  }

  .header-title {
    font-size: 20px;
    font-weight: 600;
    color: #303133;
 }
}

// 组织详情弹窗样式
.organization-detail-dialog {
  :deep(.el-dialog) {
    max-height: 90vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  
  :deep(.el-dialog__body) {
    flex: 1;
    overflow-y: auto;
    max-height: calc(90vh - 120px);
    padding: 20px 24px;
    
    /* 自定义滚动样式 */
    &::-webkit-scrollbar {
      width: 8px;
    }
    
    &::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 4px;
    }
    
    &::-webkit-scrollbar-thumb {
      background: #c1c1c1;
      border-radius: 4px;
      
      &:hover {
        background: #a8a8a8;
      }
    }
  }
  
  :deep(.el-dialog__footer) {
    flex-shrink: 0;
    border-top: 1px solid #f0f0f0;
    padding: 16px 24px;
  }
}

// 组织详情容器
.organization-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;

  // 组织信息卡片
  .org-info-card {
    border: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);

    .org-profile {
      display: flex;
      gap: 24px;
      align-items: flex-start;

      .icon-section {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 120px;
        height: 120px;
        background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        border-radius: 12px;

        .org-icon {
          &.company { color: #409eff; }
          &.department { color: #67c23a; }
          &.team { color: #e6a23c; }
          &.group { color: #909399; }
        }
      }

      .info-section {
        flex: 1;

        .org-name {
          margin: 0 0 12px 0;
          font-size: 24px;
          font-weight: 600;
          color: #303133;
          display: flex;
          align-items: center;
          gap: 12px;

          .el-icon {
            color: #409eff;
            font-size: 20px;
          }

          .root-tag {
            margin-left: 8px;
          }
        }

        .org-code {
          margin: 0 0 20px 0;
          font-size: 16px;
          color: #606266;
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Courier New', monospace;

          .el-icon {
            color: #909399;
            font-size: 16px;
          }
        }

        .org-tags {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;

          .el-tag {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 8px 16px;
            font-size: 14px;
            border-radius: 20px;

            .el-icon {
              font-size: 14px;
            }
          }
        }
      }
    }
  }

  // 详细信息卡片
  .org-details-card, .children-card {
    border: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);

    .card-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      font-weight: 600;
      color: #303133;

      .el-icon {
        color: #409eff;
        font-size: 18px;
      }
    }
  }

  .detail-item {
    margin-bottom: 20px;

    .detail-label {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 14px;
      font-weight: 500;
      color: #909399;

      .el-icon {
        color: #909399;
        font-size: 16px;
      }
    }

    .detail-value {
      font-size: 16px;
      color: #303133;
      padding: 8px 12px;
      background: #f8f9fa;
      border-radius: 6px;
      border-left: 3px solid #409eff;

      &.description {
        white-space: pre-wrap;
        line-height: 1.6;
      }
    }
  }

  // 子组织列表
  .children-list {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .child-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover {
        background: #e8f4fd;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }

      .child-icon {
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: white;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

        .el-icon {
          font-size: 20px;

          &.company { color: #409eff; }
          &.department { color: #67c23a; }
          &.team { color: #e6a23c; }
          &.group { color: #909399; }
        }
      }

      .child-info {
        flex: 1;
        margin-left: 16px;
        .child-name {
          font-size: 16px;
          font-weight: 500;
          color: #303133;
          margin-bottom: 4px;
        }

        .child-type {
          font-size: 14px;
          color: #909399;
        }
      }

      .child-status {
        .el-tag {
          border-radius: 12px;
        }
      }
    }
  }
}

// 对话框底部
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;

  .el-button {
    padding: 12px 24px;
    border-radius: 8px;
    font-weight: 500;
    transition: all 0.3s ease;

    &:hover {
      transform: translateY(-1px);
    }

    .el-icon {
      margin-right: 6px;
    }
  }
}
</style>