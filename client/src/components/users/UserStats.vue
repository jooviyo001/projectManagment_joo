<template>
  <div class="user-stats-container">
    <el-row :gutter="16">
      <!-- 总用户数 -->
      <el-col :xs="24" :sm="12" :md="6">
        <el-card 
          class="stats-card total-users" 
          :class="{ active: statusFilter === 'all' }"
          @click="handleFilterChange('all')"
        >
          <div class="stats-content">
            <div class="stats-icon">
              <el-icon><User /></el-icon>
            </div>
            <div class="stats-info">
              <div class="stats-number">{{ totalUsers }}</div>
              <div class="stats-label">总用户数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 活跃用户数 -->
      <el-col :xs="24" :sm="12" :md="6">
        <el-card 
          class="stats-card active-users"
          :class="{ active: statusFilter === 'active' }"
          @click="handleFilterChange('active')"
        >
          <div class="stats-content">
            <div class="stats-icon">
              <el-icon><CircleCheck /></el-icon>
            </div>
            <div class="stats-info">
              <div class="stats-number">{{ activeUsers }}</div>
              <div class="stats-label">活跃用户</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 管理员数 -->
      <el-col :xs="24" :sm="12" :md="6">
        <el-card 
          class="stats-card admin-users"
          :class="{ active: statusFilter === 'admin' }"
          @click="handleFilterChange('admin')"
        >
          <div class="stats-content">
            <div class="stats-icon">
              <el-icon><UserFilled /></el-icon>
            </div>
            <div class="stats-info">
              <div class="stats-number">{{ adminUsers }}</div>
              <div class="stats-label">管理员</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 禁用用户数 -->
      <el-col :xs="24" :sm="12" :md="6">
        <el-card 
          class="stats-card inactive-users"
          :class="{ active: statusFilter === 'inactive' }"
          @click="handleFilterChange('inactive')"
        >
          <div class="stats-content">
            <div class="stats-icon">
              <el-icon><CircleClose /></el-icon>
            </div>
            <div class="stats-info">
              <div class="stats-number">{{ inactiveUsers }}</div>
              <div class="stats-label">禁用用户</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { User, CircleCheck, UserFilled, CircleClose } from '@element-plus/icons-vue'
import type { User as UserType } from '@/types/user'

interface Props {
  users: UserType[]
  statusFilter: string
  total?: number
}

interface Emits {
  (e: 'filter-change', filter: string): void
}

const props = withDefaults(defineProps<Props>(), {
  total: 0
})
const emit = defineEmits<Emits>()

const totalUsers = computed(() => props.total || 0)

const activeUsers = computed(() => 
  props.users.filter(user => user.status === 'active' || user.is_active).length
)

const adminUsers = computed(() => 
  props.users.filter(user => user.role === 'admin' || user.role === 'super_admin').length
)

const inactiveUsers = computed(() => 
  props.users.filter(user => user.status === 'inactive' || !user.is_active).length
)

const handleFilterChange = (filter: string) => {
  emit('filter-change', filter)
}
</script>

<style lang="less" scoped>
@import '@/styles/users/user-stats.less';
</style>
