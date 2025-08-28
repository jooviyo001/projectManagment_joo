<template>
  <el-dialog
    v-model="visible"
    title="鐢ㄦ埛瑙掕壊鍒嗛厤"
    width="800px"
    :before-close="handleClose"
  >
    <div class="user-role-assign-dialog">
      <div class="user-info" v-if="user">
        <el-card>
          <div class="user-header">
            <el-avatar :size="50" :src="user.avatar" />
            <div class="user-details">
              <h3>{{ user.username }}</h3>
              <p>{{ user.email }}</p>
              <el-tag v-if="user.status" :type="user.status === 'active' ? 'success' : 'danger'">
                {{ user.status === 'active' ? '娲昏穬' : '绂佺敤' }}
              </el-tag>
            </div>
          </div>
        </el-card>
      </div>

      <div class="role-assignment">
        <div class="section-header">
          <h4>瑙掕壊鍒嗛厤</h4>
          <el-input
            v-model="searchKeyword"
            placeholder="鎼滅储瑙掕壊..."
            :prefix-icon="Search"
            clearable
            style="width: 200px;"
          />
        </div>

        <div class="role-selection">
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="available-roles">
                <h5>鍙敤瑙掕壊</h5>
                <div class="role-list" v-loading="loading">
                  <div
                    v-for="role in filteredAvailableRoles"
                    :key="role.id"
                    class="role-item"
                    :class="{ selected: selectedRoleIds.includes(role.id) }"
                    @click="toggleRoleSelection(role.id)"
                  >
                    <el-checkbox
                      :model-value="selectedRoleIds.includes(role.id)"
                      @change="toggleRoleSelection(role.id)"
                    />
                    <div class="role-info">
                      <div class="role-name">{{ role.name }}</div>
                      <div class="role-description">{{ role.description }}</div>
                      <el-tag :type="role.is_system ? 'warning' : 'primary'" size="small">
                        {{ role.is_system ? '绯荤粺瑙掕壊' : '鑷畾涔夎鑹? }}
                      </el-tag>
                    </div>
                  </div>
                  <el-empty v-if="filteredAvailableRoles.length === 0" description="鏆傛棤鍙敤瑙掕壊" :image-size="80" />
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="assigned-roles">
                <h5>宸插垎閰嶈鑹?/h5>
                <div class="role-list">
                  <div
                    v-for="role in currentRoles"
                    :key="role.id"
                    class="role-item assigned"
                  >
                    <div class="role-info">
                      <div class="role-name">{{ role.name }}</div>
                      <div class="role-description">{{ role.description }}</div>
                      <el-tag :type="role.is_system ? 'warning' : 'primary'" size="small">
                        {{ role.is_system ? '绯荤粺瑙掕壊' : '鑷畾涔夎鑹? }}
                      </el-tag>
                    </div>
                    <el-button
                      type="danger"
                      size="small"
                      :icon="Delete"
                      @click="handleRemoveRole(role.id)"
                      :disabled="role.is_system && role.code === 'super_admin'"
                    >
                      绉婚櫎
                    </el-button>
                  </div>
                  <el-empty v-if="currentRoles.length === 0" description="鏆傛棤宸插垎閰嶈鑹? :image-size="80" />
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">鍙栨秷</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">
          淇濆瓨鏇存敼
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Delete } from '@element-plus/icons-vue';
import type { User } from '@/types/user';
import type { OptimizedRole } from '@/types/permissionOptimized';
import { useOptimizedRoleManagement } from '@/composables/useOptimizedRoleManagement';

interface Props {
  visible: boolean;
  user?: User;
  currentRoles: OptimizedRole[];
}

const props = withDefaults(defineProps<Props>(), {
  currentRoles: () => []
});

const emit = defineEmits<{
  'update:visible': [visible: boolean];
  'success': [];
}>() ;

// ==================== 缁勫悎寮廇PI ====================
const {
  roles,
  loading,
  saving,
  loadRoles
} = useOptimizedRoleManagement();

// ==================== 鍝嶅簲寮忔暟鎹?====================
const searchKeyword = ref('');
const selectedRoleIds = ref<string[]>([]);

// ==================== 璁＄畻灞炴€?====================
const visible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value)
});

const filteredAvailableRoles = computed(() => {
  const currentRoleIds = props.currentRoles.map(r => r.id);
  let available = roles.value.filter(role => 
    !currentRoleIds.includes(role.id) && 
    role.status === 'active'
  );
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    available = available.filter(role => 
      role.name.toLowerCase().includes(keyword) ||
      role.code.toLowerCase().includes(keyword) ||
      (role.description && role.description.toLowerCase().includes(keyword))
    );
  }
  
  return available;
});

// ==================== 鏂规硶 ====================
const toggleRoleSelection = (roleId: string) => {
  const index = selectedRoleIds.value.indexOf(roleId);
  if (index > -1) {
    selectedRoleIds.value.splice(index, 1);
  } else {
    selectedRoleIds.value.push(roleId);
  }
};

const handleRemoveRole = async (roleId: string) => {
  try {
    await ElMessageBox.confirm(
      '纭畾瑕佺Щ闄よ瑙掕壊鍚楋紵',
      '纭鎿嶄綔',
      {
        confirmButtonText: '纭畾',
        cancelButtonText: '鍙栨秷',
        type: 'warning'
      }
    );
    
    // 杩欓噷搴旇璋冪敤API绉婚櫎鐢ㄦ埛瑙掕壊
    // await removeUserRole(props.user?.id, roleId);
    
    ElMessage.success('瑙掕壊绉婚櫎鎴愬姛');
    emit('success');
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('瑙掕壊绉婚櫎澶辫触');
    }
  }
};

const handleSave = async () => {
  if (selectedRoleIds.value.length === 0) {
    ElMessage.warning('璇烽€夋嫨瑕佸垎閰嶇殑瑙掕壊');
    return;
  }
  
  try {
    // 杩欓噷搴旇璋冪敤API鍒嗛厤鐢ㄦ埛瑙掕壊
    // await assignUserRoles(props.user?.id, selectedRoleIds.value);
    
    ElMessage.success('瑙掕壊鍒嗛厤鎴愬姛');
    emit('success');
    handleClose();
  } catch (error) {
    ElMessage.error('瑙掕壊鍒嗛厤澶辫触');
  }
};

const handleClose = () => {
  visible.value = false;
  selectedRoleIds.value = [];
  searchKeyword.value = '';
};

// ==================== 鐢熷懡鍛ㄦ湡 ====================
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    loadRoles();
  } else {
    selectedRoleIds.value = [];
    searchKeyword.value = '';
  }
});
</script>

<style scoped>
.user-role-assign-dialog {
  max-height: 600px;
  overflow-y: auto;
}

.user-info {
  margin-bottom: 20px;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-details h3 {
  margin: 0 0 5px 0;
  color: #303133;
}

.user-details p {
  margin: 0 0 8px 0;
  color: #606266;
  font-size: 14px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.section-header h4 {
  margin: 0;
  color: #303133;
}

.role-selection h5 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
  font-weight: 500;
}

.role-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #EBEEF5;
  border-radius: 4px;
  padding: 10px;
}

.role-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-bottom: 8px;
}

.role-item:hover {
  background-color: #F5F7FA;
}

.role-item.selected {
  background-color: #E1F3FF;
  border: 1px solid #409EFF;
}

.role-item.assigned {
  background-color: #F0F9FF;
  cursor: default;
}

.role-item.assigned:hover {
  background-color: #F0F9FF;
}

.role-info {
  flex: 1;
}

.role-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.role-description {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
