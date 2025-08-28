<template>
  <div class="user-permission-list">
    <div class="user-info" v-if="user">
      <el-card>
        <div class="user-header">
          <el-avatar :size="50" :src="user.avatar" />
          <div class="user-details">
            <h3>{{ user.username }}</h3>
            <p>{{ user.email }}</p>
          </div>
        </div>
      </el-card>
    </div>

    <el-tabs v-model="activeTab" class="permission-tabs">
      <el-tab-pane label="瑙掕壊鏉冮檺" name="role">
        <div v-if="rolePermissions.length > 0">
          <h4>閫氳繃瑙掕壊鑾峰緱鐨勬潈闄?/h4>
          <el-table :data="rolePermissions" stripe border>
            <el-table-column prop="name" label="鏉冮檺鍚嶇О" />
            <el-table-column prop="code" label="鏉冮檺浠ｇ爜" />
            <el-table-column prop="role_name" label="鏉ユ簮瑙掕壊" />
            <el-table-column prop="status" label="鐘舵€?>
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
                  {{ row.status === 'active' ? '鍚敤' : '绂佺敤' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <el-empty v-else description="璇ョ敤鎴锋殏鏃犺鑹叉潈闄? />
      </el-tab-pane>

      <el-tab-pane label="鐩存帴鏉冮檺" name="direct">
        <div v-if="directPermissions.length > 0">
          <h4>鐩存帴鍒嗛厤鐨勬潈闄?/h4>
          <el-table :data="directPermissions" stripe border>
            <el-table-column prop="name" label="鏉冮檺鍚嶇О" />
            <el-table-column prop="code" label="鏉冮檺浠ｇ爜" />
            <el-table-column prop="granted_at" label="鎺堟潈鏃堕棿" />
            <el-table-column prop="granted_by" label="鎺堟潈浜? />
            <el-table-column prop="status" label="鐘舵€?>
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
                  {{ row.status === 'active' ? '鍚敤' : '绂佺敤' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="鎿嶄綔" width="100">
              <template #default="{ row }">
                <el-button
                  size="small"
                  type="danger"
                  @click="$emit('revoke', row)"
                >
                  鎾ら攢
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <el-empty v-else description="璇ョ敤鎴锋殏鏃犵洿鎺ユ潈闄? />
      </el-tab-pane>

      <el-tab-pane label="鏉冮檺瑕嗙洊" name="override">
        <div v-if="overridePermissions.length > 0">
          <h4>鏉冮檺瑕嗙洊璁剧疆</h4>
          <el-table :data="overridePermissions" stripe border>
            <el-table-column prop="name" label="鏉冮檺鍚嶇О" />
            <el-table-column prop="code" label="鏉冮檺浠ｇ爜" />
            <el-table-column prop="override_type" label="瑕嗙洊绫诲瀷">
              <template #default="{ row }">
                <el-tag :type="row.override_type === 'grant' ? 'success' : 'danger'">
                  {{ row.override_type === 'grant' ? '寮哄埗鎺堟潈' : '寮哄埗鎷掔粷' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="璁剧疆鏃堕棿" />
            <el-table-column label="鎿嶄綔" width="100">
              <template #default="{ row }">
                <el-button
                  size="small"
                  type="warning"
                  @click="$emit('removeOverride', row)"
                >
                  绉婚櫎
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <el-empty v-else description="璇ョ敤鎴锋殏鏃犳潈闄愯鐩? />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { User } from '@/types/user'
import type { Permission } from '@/types/permission'

interface UserPermission extends Permission {
  role_name?: string
  granted_at?: string
  granted_by?: string
  override_type?: 'grant' | 'deny'
}

interface Props {
  user?: User
  rolePermissions: UserPermission[]
  directPermissions: UserPermission[]
  overridePermissions: UserPermission[]
}

defineProps<Props>()

defineEmits<{
  revoke: [permission: UserPermission]
  removeOverride: [permission: UserPermission]
}>()

const activeTab = ref('role')
</script>

<style scoped>
.user-permission-list {
  width: 100%;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-details h3 {
  margin: 0 0 4px 0;
  font-size: 18px;
}

.user-details p {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.permission-tabs {
  margin-top: 16px;
}

.permission-tabs h4 {
  margin: 0 0 16px 0;
  color: #333;
}
</style>
