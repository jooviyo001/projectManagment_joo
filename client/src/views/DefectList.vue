<template>
  <PermissionGuard :requiredPermissions="['defect:read']">
    <div class="defects-page">
      <!-- 页面头部 -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-left">
            <div class="header-text">
              <h1 class="ellipse-title">缺陷管理</h1>
              <p>高效管理项目缺陷，提升产品质量</p>
            </div>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="goToPersonalDefectDashboard" size="default">
              <el-icon><Grid /></el-icon>
              个人缺陷看板
            </el-button>
          </div>
        </div>
      </div>

      <!-- 缺陷统计 -->
      <div class="defect-stats">
        <div class="stats-item" @click="handleStatsFilter('')">
          <div class="stats-number">{{ statistics.total }}</div>
          <div class="stats-label">
            <el-icon><Warning /></el-icon>
            全部缺陷
          </div>
        </div>
        <div class="stats-item" @click="handleStatsFilter('new,assigned,in_progress,reopened')">
          <div class="stats-number">{{ statistics.openDefects }}</div>
          <div class="stats-label">
            <el-icon><Clock /></el-icon>
            未解决
          </div>
        </div>
        <div class="stats-item" @click="handleStatsFilter('resolved,verified,closed')">
          <div class="stats-number">{{ statistics.resolvedDefects }}</div>
          <div class="stats-label">
            <el-icon><CircleCheck /></el-icon>
            已解决
          </div>
        </div>
        <div class="stats-item" @click="handleStatsFilter('overdue')">
          <div class="stats-number">{{ statistics.overdueDefects }}</div>
          <div class="stats-label">
            <el-icon><AlarmClock /></el-icon>
            逾期缺陷
          </div>
        </div>
      </div>

      <!-- 搜索筛选栏 -->
      <div class="search-card">
        <div class="search-filters">
          <!-- 主要搜索栏 -->
          <div class="main-search">
            <div class="search-input-wrapper">
              <el-icon class="search-icon"><Search /></el-icon>
              <el-input
                v-model="searchQuery"
                placeholder="搜索缺陷标题、描述、ID或当前责任人..."
                clearable
                @input="handleSearch"
                class="main-search-input"
                size="large"
              >
                <template #append>
                  <el-button @click="toggleAdvancedFilter" :type="showAdvancedFilter ? 'primary' : 'default'">
                    <el-icon><Filter /></el-icon>
                    {{ showAdvancedFilter ? '收起筛选' : '高级筛选' }}
                  </el-button>
                </template>
              </el-input>
            </div>
          </div>

          <!-- 快速筛选标签 -->
          <div class="quick-filters">
            <div class="quick-filters-header">
              <h3 class="quick-filters-title">快速筛选</h3>
            </div>
            <div class="filter-tags">
              <div
                v-for="tag in quickFilterTags"
                :key="tag.key"
                @click="handleQuickFilter(tag.key, tag.value)"
                class="filter-tag"
                :class="{ active: isFilterActive(tag.key, tag.value) }"
              >
                <el-icon class="tag-icon">
                  <Clock v-if="tag.icon === 'Clock'" />
                  <CircleCheck v-else-if="tag.icon === 'CircleCheck'" />
                  <Warning v-else-if="tag.icon === 'Warning'" />
                  <WarnTriangleFilled v-else-if="tag.icon === 'WarnTriangleFilled'" />
                  <User v-else-if="tag.icon === 'User'" />
                  <UserFilled v-else-if="tag.icon === 'UserFilled'" />
                  <Warning v-else />
                </el-icon>
                {{ tag.label }}
                <span v-if="tag.count !== undefined" class="count">{{ tag.count }}</span>
              </div>
            </div>
            
            <div class="filter-actions">
              <el-button @click="resetFilters" size="small" text>
                <el-icon><Refresh /></el-icon>
                清空筛选
              </el-button>
              <el-button @click="saveCurrentFilter" size="small" text v-if="hasActiveFilters">
                <el-icon><Star /></el-icon>
                保存筛选
              </el-button>
            </div>
          </div>

          <!-- 高级筛选面板 -->
          <el-collapse-transition>
            <div v-show="showAdvancedFilter" class="advanced-filter">
              <div class="advanced-filter-header">
                <h3 class="advanced-filter-title">高级筛选</h3>
              </div>
              <div class="filter-grid">
              <!-- 项目筛选 -->
              <div class="filter-item">
                <label class="filter-label">项目</label>
                <el-select
                  v-model="selectedProject"
                  placeholder="选择项目"
                  clearable
                  @change="handleProjectChange"
                  class="filter-select"
                  filterable
                >
                  <el-option
                    v-for="project in projects"
                    :key="project.id"
                    :label="project.name"
                    :value="project.id"
                  >
                    <div class="project-option">
                      <span class="project-name">{{ project.name }}</span>
                      <span class="project-desc">{{ project.description }}</span>
                    </div>
                  </el-option>
                </el-select>
              </div>
              
              <!-- 状态筛选 -->
              <div class="filter-item">
                <label class="filter-label">状态</label>
                <el-select
                  v-model="selectedStatus"
                  placeholder="选择状态"
                  clearable
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  @change="handleStatusChange"
                  class="filter-select"
                >
                  <el-option
                    v-for="status in defectStatuses"
                    :key="status.value"
                    :label="status.label"
                    :value="status.value"
                  >
                    <div class="status-option">
                      <el-tag :type="getStatusType(status.value as DefectStatus)" size="small">{{ status.label }}</el-tag>
                    </div>
                  </el-option>
                </el-select>
              </div>
              
              <!-- 优先级筛选 -->
              <div class="filter-item">
                <label class="filter-label">优先级</label>
                <el-select
                  v-model="selectedPriority"
                  placeholder="选择优先级"
                  clearable
                  multiple
                  collapse-tags
                  @change="handlePriorityChange"
                  class="filter-select"
                >
                  <el-option
                    v-for="priority in defectPriorities"
                    :key="priority.value"
                    :label="priority.label"
                    :value="priority.value"
                  >
                    <div class="priority-option">
                      <el-tag :type="getPriorityType(priority.value as ExtendedPriority)" size="small">{{ priority.label }}</el-tag>
                    </div>
                  </el-option>
                </el-select>
              </div>

              <!-- 严重程度筛选 -->
              <div class="filter-item">
                  <label class="filter-label">严重程度</label>
                  <el-select
                    v-model="selectedSeverity"
                    placeholder="选择严重程度"
                    clearable
                    multiple
                    collapse-tags
                    @change="handleSeverityChange"
                    class="filter-select"
                  >
                    <el-option
                      v-for="severity in defectSeverities"
                      :key="severity.value"
                      :label="severity.label"
                      :value="severity.value"
                    >
                      <div class="severity-option">
                        <el-tag :type="getSeverityType(severity.value as DefectSeverity)" size="small">{{ severity.label }}</el-tag>
                      </div>
                    </el-option>
                  </el-select>
              </div>
              
              <!-- 当前责任人筛选 -->
              <div class="filter-item">
                <label class="filter-label">当前责任人</label>
                <el-select
                  v-model="selectedAssignee"
                  placeholder="选择当前责任人"
                  clearable
                  filterable
                  remote
                  :remote-method="searchUsers"
                  @change="handleAssigneeChange"
                  class="filter-select"
                >
                  <el-option
                    v-for="user in filteredUsers"
                    :key="user.id"
                    :label="user.name || user.username"
                    :value="user.id"
                  >
                    <div class="user-option">
                      <el-avatar :size="20" class="user-avatar">
                        <template v-if="user.avatar">
                          <img :src="user.avatar" :alt="user.name || user.username" />
                        </template>
                        <template v-else>
                          {{ getUserInitial(user.name || user.username) }}
                        </template>
                      </el-avatar>
                      <span class="user-name">{{ user.name || user.username }}</span>
                    </div>
                  </el-option>
                </el-select>
              </div>
              
              <!-- 处理人筛选 -->
              <div class="filter-item">
                <label class="filter-label">处理人</label>
                <el-select
                  v-model="selectedHandler"
                  placeholder="选择处理人"
                  clearable
                  filterable
                  remote
                  :remote-method="searchUsers"
                  @change="handleHandlerChange"
                  class="filter-select"
                >
                  <el-option
                    v-for="user in filteredUsers"
                    :key="user.id"
                    :label="user.name || user.username"
                    :value="user.id"
                  >
                    <div class="user-option">
                      <el-avatar :size="20" class="user-avatar">
                        <template v-if="user.avatar">
                          <img :src="user.avatar" :alt="user.name || user.username" />
                        </template>
                        <template v-else>
                          {{ getUserInitial(user.name || user.username) }}
                        </template>
                      </el-avatar>
                      <span class="user-name">{{ user.name || user.username }}</span>
                    </div>
                  </el-option>
                </el-select>
              </div>
              
              <!-- 验证人筛选 -->
              <div class="filter-item">
                <label class="filter-label">验证人</label>
                <el-select
                  v-model="selectedVerifier"
                  placeholder="选择验证人"
                  clearable
                  filterable
                  remote
                  :remote-method="searchUsers"
                  @change="handleVerifierChange"
                  class="filter-select"
                >
                  <el-option
                    v-for="user in filteredUsers"
                    :key="user.id"
                    :label="user.name || user.username"
                    :value="user.id"
                  >
                    <div class="user-option">
                      <el-avatar :size="20" class="user-avatar">
                        <template v-if="user.avatar">
                          <img :src="user.avatar" :alt="user.name || user.username" />
                        </template>
                        <template v-else>
                          {{ getUserInitial(user.name || user.username) }}
                        </template>
                      </el-avatar>
                      <span class="user-name">{{ user.name || user.username }}</span>
                    </div>
                  </el-option>
                </el-select>
              </div>
              
              <!-- 创建时间筛选 -->
              <div class="filter-item">
                <label class="filter-label">创建时间</label>
                <el-date-picker
                  v-model="dateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  @change="handleDateRangeChange"
                  class="filter-select"
                  size="default"
                />
              </div>
              

              
              <!-- 高级选项 -->
              <div class="filter-item">
                <label class="filter-label">高级选项</label>
                <div class="checkbox-group">
                  <el-checkbox v-model="onlyMyDefects" @change="handleMyDefectsChange">
                    只看我的缺陷
                  </el-checkbox>
                  <el-checkbox v-model="onlyOverdue" @change="handleOverdueChange">
                    只看逾期缺陷
                  </el-checkbox>
                  <el-checkbox v-model="onlyUnassigned" @change="handleUnassignedChange">
                    只看未分配
                  </el-checkbox>
                </div>
              </div>
            </div>
            
            <!-- 筛选操作按钮 -->
            <div class="filter-actions-bar">
              <div class="filter-summary">
                <span v-if="hasActiveFilters" class="active-filters">
                  <span class="filter-count">{{ activeFiltersCount }}</span>
                  个筛选条件已激活
                  <el-button @click="resetFilters" size="small" text class="clear-filters">
                    <el-icon><Close /></el-icon>
                    清除
                  </el-button>
                </span>
              </div>
              <div class="filter-buttons">
                <el-button @click="resetFilters" size="default">
                  <el-icon><Refresh /></el-icon>
                  重置筛选
                </el-button>
                <el-button type="primary" @click="applyFilters" size="default">
                  <el-icon><Search /></el-icon>
                  应用筛选
                </el-button>
              </div>
            </div>
          </div>
        </el-collapse-transition>
        </div>
      </div>

      <!-- 主要内容区域 -->
      <div class="main-content">
        <!-- 工具栏 -->
        <div class="content-toolbar">
          <div class="toolbar-left">
            <el-button type="primary" @click="goToCreateDefect" size="default">
              <el-icon><Plus /></el-icon>
              新建缺陷
            </el-button>
            <el-dropdown @command="handleBatchAction" v-if="selectedDefects.length > 0">
              <el-button size="default">
                批量操作 ({{ selectedDefects.length }})
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="batch-status">批量更新状态</el-dropdown-item>
                  <el-dropdown-item command="batch-priority">批量设置优先级</el-dropdown-item>
                  <el-dropdown-item command="batch-export">导出选中</el-dropdown-item>
                  <el-dropdown-item command="batch-delete" divided>批量删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            
            <!-- 批量分配下拉菜单 -->
            <el-dropdown @command="handleBatchAssignToUser" v-if="selectedDefects.length > 0">
              <el-button type="success" size="default">
                批量分配 ({{ selectedDefects.length }})
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu class="assign-dropdown">
                  <div class="assign-search">
                    <el-input
                      v-model="userSearchKeyword"
                      placeholder="搜索用户..."
                      size="small"
                      :prefix-icon="Search"
                      clearable
                      @click.stop
                    />
                  </div>
                  <div class="assign-users">
                    <el-dropdown-item
                      v-for="user in filteredUsers.slice(0, 10)"
                      :key="user.id"
                      :command="user.id"
                      class="assign-user-item"
                    >
                      <div class="user-info">
                            <el-avatar :size="20" class="user-avatar">
                              <template v-if="user.avatar">
                                <img :src="user.avatar" :alt="user.name || user.username" />
                              </template>
                              <template v-else>
                                {{ getUserInitial(user.name || user.username) }}
                              </template>
                            </el-avatar>
                            <div class="user-details">
                              <div class="user-name">{{ user.name || user.username }}</div>
                              <div class="user-role">{{ user.role || '成员' }}</div>
                            </div>
                          </div>
                    </el-dropdown-item>
                    <el-dropdown-item v-if="filteredUsers.length === 0" disabled>
                      暂无匹配用户
                    </el-dropdown-item>
                    <el-dropdown-item v-if="filteredUsers.length > 10" disabled>
                      还有 {{ filteredUsers.length - 10 }} 个用户...
                    </el-dropdown-item>
                  </div>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
          <div class="toolbar-right">
            <el-button-group>
              <el-button 
                :type="viewMode === 'table' ? 'primary' : 'default'"
                @click="viewMode = 'table'"
                size="default"
              >
                <el-icon><List /></el-icon>
              </el-button>
              <el-button 
                :type="viewMode === 'card' ? 'primary' : 'default'"
                @click="viewMode = 'card'"
                size="default"
              >
                <el-icon><Grid /></el-icon>
              </el-button>
            </el-button-group>
            <el-button @click="refreshDefects" size="default">
              <el-icon><Refresh /></el-icon>
            </el-button>
            <el-button size="default" :icon="Download" @click="exportDefects">
              导出
            </el-button>
          </div>
        </div>

        <!-- 表格视图 -->
        <div v-if="viewMode === 'table'" class="table-view">
          <div class="table-container">
            <el-table
              :data="displayDefects"
              v-loading="loading"
              @selection-change="handleSelectionChange"
              @sort-change="handleSortChange"
              stripe
              class="defect-table"
            >
            <el-table-column type="selection" width="50" fixed="left" />
            <el-table-column prop="id" label="ID" width="160" sortable fixed="left" />
            <el-table-column prop="title" label="标题" width="280" show-overflow-tooltip>
              <template #default="{ row }">
                <div class="defect-title" :class="{ 'overdue-title': isOverdue(row.due_date) }">
                  <el-link @click="viewDefect(row)" type="primary" :class="{ 'overdue-link': isOverdue(row.due_date) }">
                    {{ row.title }}
                  </el-link>
                  <div class="defect-tags" v-if="row.tags && row.tags.length > 0">
                    <el-tag v-for="tag in row.tags" :key="tag" size="small" class="tag-item">
                      {{ tag }}
                    </el-tag>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="130">
              <template #default="{ row }">
                <el-select
                  v-model="row.status"
                  @change="(value) => handleFieldUpdate(row, 'status', value)"
                  size="small"
                  style="width: 100%"
                >
                  <el-option
                    v-for="status in defectStatuses"
                    :key="status.value"
                    :label="status.label"
                    :value="status.value"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="priority" label="优先级" width="110">
              <template #default="{ row }">
                <el-select
                  v-model="row.priority"
                  @change="(value) => handleFieldUpdate(row, 'priority', value)"
                  size="small"
                  style="width: 100%"
                >
                  <el-option
                    v-for="priority in defectPriorities"
                    :key="priority.value"
                    :label="priority.label"
                    :value="priority.value"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="severity" label="严重程度" width="130">
              <template #default="{ row }">
                <el-tag 
                  :type="getSeverityType(row.severity)" 
                  size="small"
                  @click="handleSeverityClick(row)"
                  style="cursor: pointer; width: 100%; text-align: center;"
                >
                  {{ getSeverityLabel(row.severity) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="project" label="项目" width="160" show-overflow-tooltip>
              <template #default="{ row }">
                {{ getpermission_name(row.project_id) }}
              </template>
            </el-table-column>
            <el-table-column prop="assignee" label="当前责任人" width="130">
              <template #default="{ row }">
                <div class="user-info" v-if="row.assignee_id">
                  <el-avatar :size="22" class="user-avatar">
                    <template v-if="getUserAvatar(row.assignee_id)">
                      <img :src="getUserAvatar(row.assignee_id)" :alt="getUserName(row.assignee_id)" />
                    </template>
                    <template v-else>
                      {{ getUserInitial(getUserName(row.assignee_id)) }}
                    </template>
                  </el-avatar>
                  <span>{{ getUserName(row.assignee_id) }}</span>
                </div>
                <span v-else class="text-gray">未分配</span>
              </template>
            </el-table-column>
            <el-table-column prop="handler" label="处理人" width="130">
              <template #default="{ row }">
                <el-dropdown @command="(userId) => updateHandler(row, userId)" trigger="click">
                  <div class="user-info clickable" v-if="row.handler_id">
                    <el-avatar :size="24" class="user-avatar">
                      <template v-if="getUserAvatar(row.handler_id)">
                        <img :src="getUserAvatar(row.handler_id)" :alt="getUserName(row.handler_id)" />
                      </template>
                      <template v-else>
                        {{ getUserInitial(getUserName(row.handler_id)) }}
                      </template>
                    </el-avatar>
                    <span>{{ getUserName(row.handler_id) }}</span>
                    <el-icon class="edit-icon"><ArrowDown /></el-icon>
                  </div>
                  <span v-else class="text-gray clickable">未指定 <el-icon class="edit-icon"><ArrowDown /></el-icon></span>
                  <template #dropdown>
                    <el-dropdown-menu class="assign-dropdown">
                      <div class="assign-search">
                        <el-input
                          v-model="userSearchKeyword"
                          placeholder="搜索用户..."
                          size="small"
                          :prefix-icon="Search"
                          clearable
                          @click.stop
                        />
                      </div>
                      <div class="assign-users">
                        <el-dropdown-item
                          v-for="user in filteredUsers.slice(0, 10)"
                          :key="user.id"
                          :command="user.id"
                          class="assign-user-item"
                        >
                          <div class="user-info">
                            <el-avatar :size="20" class="user-avatar">
                              <template v-if="user.avatar">
                                <img :src="user.avatar" :alt="user.name || user.username" />
                              </template>
                              <template v-else>
                                {{ getUserInitial(user.name || user.username) }}
                              </template>
                            </el-avatar>
                            <div class="user-details">
                              <div class="user-name">{{ user.name || user.username }}</div>
                              <div class="user-role">{{ user.role || '成员' }}</div>
                            </div>
                          </div>
                        </el-dropdown-item>
                        <el-dropdown-item v-if="filteredUsers.length === 0" disabled>
                          暂无匹配用户
                        </el-dropdown-item>
                        <el-dropdown-item command="null" class="clear-assignment">
                          <el-icon><Close /></el-icon>
                          清除处理人
                        </el-dropdown-item>
                      </div>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
            <el-table-column prop="verifier" label="验证人" width="130">
              <template #default="{ row }">
                <el-dropdown @command="(userId) => updateVerifier(row, userId)" trigger="click">
                  <div class="user-info clickable" v-if="row.verifier_id">
                    <el-avatar :size="22" class="user-avatar">
                      <template v-if="getUserAvatar(row.verifier_id)">
                        <img :src="getUserAvatar(row.verifier_id)" :alt="getUserName(row.verifier_id)" />
                      </template>
                      <template v-else>
                        {{ getUserInitial(getUserName(row.verifier_id)) }}
                      </template>
                    </el-avatar>
                    <span>{{ getUserName(row.verifier_id) }}</span>
                    <el-icon class="edit-icon"><ArrowDown /></el-icon>
                  </div>
                  <span v-else class="text-gray clickable">未指定 <el-icon class="edit-icon"><ArrowDown /></el-icon></span>
                  <template #dropdown>
                    <el-dropdown-menu class="assign-dropdown">
                      <div class="assign-search">
                        <el-input
                          v-model="userSearchKeyword"
                          placeholder="搜索用户..."
                          size="small"
                          :prefix-icon="Search"
                          clearable
                          @click.stop
                        />
                      </div>
                      <div class="assign-users">
                        <el-dropdown-item
                          v-for="user in filteredUsers.slice(0, 10)"
                          :key="user.id"
                          :command="user.id"
                          class="assign-user-item"
                        >
                          <div class="user-info">
                            <el-avatar :size="20" class="user-avatar">
                              <template v-if="user.avatar">
                                <img :src="user.avatar" :alt="user.name || user.username" />
                              </template>
                              <template v-else>
                                {{ getUserInitial(user.name || user.username) }}
                              </template>
                            </el-avatar>
                            <div class="user-details">
                              <div class="user-name">{{ user.name || user.username }}</div>
                              <div class="user-role">{{ user.role || '成员' }}</div>
                            </div>
                          </div>
                        </el-dropdown-item>
                        <el-dropdown-item v-if="filteredUsers.length === 0" disabled>
                          暂无匹配用户
                        </el-dropdown-item>
                        <el-dropdown-item command="null" class="clear-assignment">
                          <el-icon><Close /></el-icon>
                          清除验证人
                        </el-dropdown-item>
                      </div>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
            <el-table-column prop="due_date" label="截止时间" width="150" sortable>
              <template #default="{ row }">
                <div class="due-date-cell" :class="{ 'overdue': isOverdue(row.due_date) }">
                  <span class="due-date-text">{{ formatdue_date(row.due_date) }}</span>
                  <el-tag v-if="isOverdue(row.due_date)" type="danger" size="small" class="overdue-tag">
                    <el-icon><Warning /></el-icon>
                    逾期
                  </el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="创建时间" width="150" sortable>
              <template #default="{ row }">
                {{ formatDate(row.created_at) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button-group>
                  <el-button size="small" @click="viewDefect(row)">
                    <el-icon><View /></el-icon>
                  </el-button>
                  <el-button size="small" @click="handleEdit(row)">
                    <el-icon><Edit /></el-icon>
                  </el-button>
                  <el-dropdown @command="(userId) => assignDefect(row, userId)" trigger="click">
                    <el-button size="small">
                      <el-icon><User /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu class="assign-dropdown">
                        <div class="assign-search">
                          <el-input
                            v-model="userSearchKeyword"
                            placeholder="搜索用户..."
                            size="small"
                            :prefix-icon="Search"
                            clearable
                            @click.stop
                          />
                        </div>
                        <div class="assign-users">
                          <el-dropdown-item
                            v-for="user in filteredUsers.slice(0, 10)"
                            :key="user.id"
                            :command="user.id"
                            class="assign-user-item"
                          >
                            <div class="user-info">
                              <el-avatar :size="20" class="user-avatar">
                                <template v-if="user.avatar">
                                  <img :src="user.avatar" :alt="user.name || user.username" />
                                </template>
                                <template v-else>
                                  {{ getUserInitial(user.name || user.username) }}
                                </template>
                              </el-avatar>
                              <div class="user-details">
                                <div class="user-name">{{ user.name || user.username }}</div>
                                <div class="user-role">{{ user.role || '成员' }}</div>
                              </div>
                            </div>
                          </el-dropdown-item>
                          <el-dropdown-item v-if="filteredUsers.length === 0" disabled>
                            暂无匹配用户
                          </el-dropdown-item>
                          <el-dropdown-item v-if="filteredUsers.length > 10" disabled>
                            还有 {{ filteredUsers.length - 10 }} 个用户...
                          </el-dropdown-item>
                        </div>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                  <el-button size="small" type="danger" @click="handleDelete(row)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </el-button-group>
              </template>
            </el-table-column>
            </el-table>
          </div>
        </div>

        <!-- 卡片视图 -->
        <div v-else class="card-view">
          <div class="defects-grid">
            <div 
              v-for="defect in displayDefects" 
              :key="defect.id" 
              class="defect-card"
              @click="viewDefect(defect)"
            >
              <div class="card-header">
                <div class="card-title">
                  <el-checkbox 
                    :model-value="selectedDefects.includes(defect.id)"
                    @change="handleCardSelection(defect.id, $event)"
                    @click.stop
                  />
                  <span class="defect-id">#{{ defect.id }}</span>
                  <h4>{{ defect.title }}</h4>
                </div>
                <el-dropdown @command="(command) => handleCardAction(command, defect)" @click.stop>
                  <el-button text>
                    <el-icon><MoreFilled /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="view">查看详情</el-dropdown-item>
                      <el-dropdown-item command="edit">编辑</el-dropdown-item>
                      <el-dropdown-item command="assign">分配</el-dropdown-item>
                      <el-dropdown-item command="copy">复制</el-dropdown-item>
                      <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              
              <div class="card-content">
                <p class="defect-description">{{ defect.description || '暂无描述' }}</p>
                
                <div class="defect-tags" v-if="defect.tags && defect.tags.length > 0">
                  <el-tag v-for="tag in defect.tags" :key="tag" size="small" class="tag-item">
                    {{ tag }}
                  </el-tag>
                </div>
              </div>
              
              <div class="card-footer">
                <div class="defect-meta">
                  <el-tag :type="getStatusType(defect.status)" size="small">
                    {{ getStatusLabel(defect.status) }}
                  </el-tag>
                  <el-tag :type="getPriorityType(defect.priority)" size="small">
                    {{ getPriorityLabel(defect.priority) }}
                  </el-tag>
                  <el-tag :type="getSeverityType(defect.severity)" size="small">
                    {{ getSeverityLabel(defect.severity) }}
                  </el-tag>
                </div>
                
                <div class="defect-info">
                  <div class="project-info">
                    <el-icon><Folder /></el-icon>
                    <span>{{ getpermission_name(defect.project_id) }}</span>
                  </div>
                  <div class="time-info">
                    <el-icon><Clock /></el-icon>
                    <span>{{ formatDate(defect.created_at) }}</span>
                  </div>
                  <div class="assignee-info" v-if="defect.assignee_id">
                    <el-avatar :size="20" class="user-avatar">
                      <template v-if="getUserAvatar(defect.assignee_id)">
                        <img :src="getUserAvatar(defect.assignee_id)" :alt="getUserName(defect.assignee_id)" />
                      </template>
                      <template v-else>
                        {{ getUserInitial(getUserName(defect.assignee_id)) }}
                      </template>
                    </el-avatar>
                    <span>{{ getUserName(defect.assignee_id) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div class="pagination-wrapper">
          <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.limit"
            :page-sizes="[10, 20, 50, 100]"
            :total="pagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
        </div>
      </div>

      <!-- 新增/编辑缺陷对话框 -->
      <DefectDetail
        v-model:visible="showCreateDialog"
        :defect="editingDefect"
        :mode="editingDefect ? 'edit' : 'create'"
        :projects="projects"
        :users="users"
        :submitting="submitting"
        @create="handleCreateDefect"
        @edit="handleEditDefect"
        @close="handleDialogClose"
      />

      <!-- 缺陷详情对话框 -->
      <DefectDetail
        v-model:visible="showDetailDialog"
        :defect="selectedDefect"
        :mode="detailMode"
        :loading="detailLoading"
        :projects="projects"
        :users="users"
        @edit="handleEditFromDetail"
        @status-change="handleStatusChange"
        @assign="handleAssign"
        @delete="handleDelete"
        @close="handleDetailClose"
      />
    </div>
    
    <!-- 分配对话框已移除，使用任务列表的分配方式 -->
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue';
import { useRouter } from 'vue-router';
import PermissionGuard from '@/components/PermissionGuard.vue';
import DefectDetail from '@/components/defects/DefectDetail.vue';
// 移除分配对话框组件导入
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Plus,
  Refresh,
  Warning,
  Check,
  CircleCheck,
  Clock,
  User,
  List,
  Download,
  Grid,
  Search,
  ArrowDown,
  View,
  Edit,
  Delete,
  MoreFilled,
  Folder,
  Filter,
  WarnTriangleFilled,
  UserFilled,
  Close,
  Star,
  AlarmClock,
  WarningFilled
} from '@element-plus/icons-vue';
import type { 
  Defect, 
  DefectStatistics,
  DefectStatus,
  DefectSeverity
} from '@/types';
import type { ExtendedPriority } from '@/constants/priority';

// 后端返回的统计数据格式
interface BackendDefectStatistics {
  total_count: number;
  unresolved_count: number;
  resolved_count: number;
  overdue_count: number;
}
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
import {
  getDefectsPagination,
  createDefect as createDefectApi,
  updateDefect as updateDefectApi,
  deleteDefect as deleteDefectApi,
  getDefectStatistics,
  changeDefectStatus,
  assignDefect as assignDefectApi
} from '@/api/defects';
import { getProjects } from '@/api/projects';
import { getUsersPagination } from '@/api/users';
import { clearAuth } from '@/utils/auth';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { resolveAvatarUrl } from '@/utils/avatar';
import { defectErrorHandler } from '@/utils/errorHandler';



// 路由
const router = useRouter();

// 响应式数据
const showCreateDialog = ref(false);
const showDetailDialog = ref(false);
const detailMode = ref<'view' | 'edit'>('view');
const editingDefect = ref<Defect | null>(null);
const selectedDefect = ref<Defect | null>(null);
const submitting = ref(false);
const lastCreateTime = ref(0);
const lastEditTime = ref(0);
const detailLoading = ref(false);
const searchResults = ref<Defect[]>([]);
const isSearchActive = ref(false);

// 视图模式
const viewMode = ref<'table' | 'card'>('table');

// 搜索和筛选
const searchQuery = ref('');
const selectedProject = ref('');
const selectedStatus = ref<string | undefined>(undefined);
const multipleStatusFilter = ref<string[]>([]);
const selectedPriority = ref<string[]>([]);
const selectedSeverity = ref<string[]>([]);
const selectedAssignee = ref('');
const selectedHandler = ref('');
const selectedVerifier = ref('');
const dateRange = ref<[Date, Date] | null>(null);

// 高级筛选
const showAdvancedFilter = ref(false);
const onlyMyDefects = ref(false);
const onlyOverdue = ref(false);
const onlyUnassigned = ref(false);

// 选中的缺陷
const selectedDefects = ref<string[]>([]);

// 数据
const defects = ref<Defect[]>([]);
const projects = ref<any[]>([]);
const users = ref<any[]>([]);
// 分页数据
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0
});
const statistics = ref<DefectStatistics>({
  total: 0,
  byStatus: {
    new: 0,
    assigned: 0,
    in_progress: 0,
    resolved: 0,
    verified: 0,
    closed: 0,
    reopened: 0
  },
  byPriority: {
    lowest: 0,
    low: 0,
    medium: 0,
    high: 0,
    urgent: 0,
    critical: 0
  },
  bySeverity: {
    trivial: 0,
    minor: 0,
    major: 0,
    important: 0,
    critical: 0,
    urgent: 0,
    blocker: 0
  },
  byType: {
    bug: 0,
    performance: 0,
    ui_bug: 0,
    compatibility: 0,
    security: 0
  },
  bySource: {
    testing: 0,
    production: 0,
    code_review: 0,
    user_feedback: 0,
    monitoring: 0
  },
  openDefects: 0,
  resolvedDefects: 0,
  overdueDefects: 0,
  myDefects: 0,
  myReportedDefects: 0,
  avgResolutionTime: 0,
  resolutionRate: 0
});
const loading = ref(false);

// 快速筛选标签
const quickFilterTags = computed(() => [
  {
    key: 'status',
    value: 'new,assigned,in_progress,reopened',
    label: '待处理',
    icon: 'Clock',
    count: statistics.value.openDefects
  },
  {
    key: 'status',
    value: 'resolved,verified,closed',
    label: '已解决',
    icon: 'CircleCheck',
    count: statistics.value.resolvedDefects
  },
  {
    key: 'priority',
    value: 'high,critical',
    label: '高优先级',
    icon: 'Warning',
    count: (statistics.value.byPriority?.high || 0) + (statistics.value.byPriority?.critical || 0)
  },
  {
    key: 'severity',
    value: 'important,critical,urgent,blocker',
    label: '严重缺陷',
    icon: 'WarnTriangleFilled',
    count: (statistics.value.bySeverity?.important || 0) + (statistics.value.bySeverity?.critical || 0) + (statistics.value.bySeverity?.urgent || 0) + (statistics.value.bySeverity?.blocker || 0)
  },
  {
    key: 'assignee',
    value: 'me',
    label: '我的缺陷',
    icon: 'User',
    count: statistics.value.myDefects
  },
  {
    key: 'assignee',
    value: 'unassigned',
    label: '未分配',
    icon: 'UserFilled',
    count: undefined
  }
]);

// 计算属性
const displayDefects = computed(() => {
  const result = isSearchActive.value ? searchResults.value : defects.value;
  return Array.isArray(result) ? result : [];
});

// 是否有活跃的筛选条件
const hasActiveFilters = computed(() => {
  return !!(searchQuery.value ||
    selectedProject.value ||
    selectedStatus.value ||
    multipleStatusFilter.value.length ||
    (Array.isArray(selectedPriority.value) ? selectedPriority.value.length : selectedPriority.value) ||
    (Array.isArray(selectedSeverity.value) ? selectedSeverity.value.length : selectedSeverity.value) ||
    selectedAssignee.value ||
    selectedHandler.value ||
    selectedVerifier.value ||
    dateRange.value ||
    onlyMyDefects.value ||
    onlyOverdue.value ||
    onlyUnassigned.value);
});

// 活跃筛选条件数量
const activeFiltersCount = computed(() => {
  let count = 0;
  if (searchQuery.value) count++;
  if (selectedProject.value) count++;
  if (selectedStatus.value) count++;
  if (Array.isArray(selectedPriority.value) ? selectedPriority.value.length : selectedPriority.value) count++;
  if (Array.isArray(selectedSeverity.value) ? selectedSeverity.value.length : selectedSeverity.value) count++;
  if (selectedAssignee.value) count++;
  if (selectedHandler.value) count++;
  if (selectedVerifier.value) count++;
  if (dateRange.value) count++;
  if (onlyMyDefects.value) count++;
  if (onlyOverdue.value) count++;
  if (onlyUnassigned.value) count++;
  return count;
});

// 搜索处理
const handleSearchResults = (results: Defect[]) => {
  searchResults.value = results;
  isSearchActive.value = true;
};

const handleSearchReset = () => {
  searchResults.value = [];
  isSearchActive.value = false;
};

// 打开新建缺陷对话框
const goToCreateDefect = () => {
  editingDefect.value = null;
  showCreateDialog.value = true;
};

// 查看缺陷详情
const viewDefect = async (defect: Defect) => {
  selectedDefect.value = defect;
  detailMode.value = 'view';
  showDetailDialog.value = true;
};

// 编辑缺陷
const handleEdit = (defect: Defect) => {
  editingDefect.value = defect;
  showCreateDialog.value = true;
};

// 从详情页编辑
const handleEditFromDetail = (defect: Defect) => {
  detailMode.value = 'edit';
};

// 删除缺陷
const handleDelete = async (defect: Defect) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除缺陷 "${defect.title}" 吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    await deleteDefectApi(defect.id);
    ElMessage.success(defectErrorHandler.delete.success());
    await refreshDefects();
    await loadStatistics(); // 刷新统计数据
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除缺陷失败:', error);
      ElMessage.error(defectErrorHandler.delete.failed());
    }
  }
};

// 批量操作处理
const handleBatchAction = async (command: string) => {
  if (selectedDefects.value.length === 0) {
    ElMessage.warning('请先选择要操作的缺陷');
    return;
  }

  const selectedDefectObjects = defects.value.filter(d => selectedDefects.value.includes(d.id));
  
  switch (command) {
    case 'batch-status':
      await handleBatchStatusUpdate();
      break;
    case 'batch-priority':
      await handleBatchPriorityUpdate();
      break;
    case 'batch-export':
      await exportSelectedDefects();
      break;
    case 'batch-delete':
      await handleBatchDelete();
      break;
    default:
      ElMessage.info(`批量操作 ${command} 功能开发中...`);
  }
};

// 批量分配处理（通过用户ID）
const handleBatchAssignToUser = async (userId: string) => {
  try {
    const selectedDefectObjects = defects.value.filter(d => selectedDefects.value.includes(d.id));
    
    if (selectedDefectObjects.length === 0) {
      ElMessage.warning('请先选择要分配的缺陷');
      return;
    }
    
    const user = users.value.find(u => u.id === userId);
    if (!user) {
      ElMessage.error('用户不存在');
      return;
    }
    
    await ElMessageBox.confirm(
      `确定要将选中的 ${selectedDefectObjects.length} 个缺陷分配给 ${user.name || user.username} 吗？`,
      '批量分配确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    loading.value = true;
    
    // 批量分配缺陷
    const promises = selectedDefectObjects.map(defect => 
      updateDefectApi(defect.id, { assignee_id: user.id })
    );
    
    await Promise.all(promises);
    ElMessage.success(defectErrorHandler.batchAssign.success());
    
    // 清空选中状态
    selectedDefects.value = [];
    
    // 刷新缺陷列表
    await refreshDefects();
    await loadStatistics();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('批量分配失败:', error);
      ElMessage.error(defectErrorHandler.batchAssign.failed());
    }
  } finally {
    loading.value = false;
  }
};

// 批量删除
const handleBatchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedDefects.value.length} 个缺陷吗？此操作不可恢复。`,
      '批量删除确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    loading.value = true;
    // TODO: 实现批量删除API调用
    // await batchDeleteDefects(selectedDefects.value);
    ElMessage.success(defectErrorHandler.batchDelete.success());
    selectedDefects.value = [];
    await refreshDefects();
    await loadStatistics(); // 刷新统计数据
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error);
      ElMessage.error(defectErrorHandler.batchDelete.failed());
    }
  } finally {
    loading.value = false;
  }
};

// 批量状态更新
const handleBatchStatusUpdate = async () => {
  ElMessage.info('批量状态更新功能开发中...');
};

// 批量优先级更新
const handleBatchPriorityUpdate = async () => {
  ElMessage.info('批量优先级设置功能开发中...');
};

// 导出选中的缺陷
const exportSelectedDefects = async () => {
  try {
    loading.value = true;
    // TODO: 实现导出API调用
    // const response = await exportDefects({ ids: selectedDefects.value });
    ElMessage.success(defectErrorHandler.export.success());
  } catch (error) {
    console.error('导出失败:', error);
    ElMessage.error(defectErrorHandler.export.failed());
  } finally {
    loading.value = false;
  }
};

// 排序变化处理
const handleSortChange = ({ column, prop, order }: any) => {
  console.log('排序变化:', { column, prop, order });
  // TODO: 实现排序逻辑，可以在这里调用API进行服务端排序
  // 或者实现客户端排序
  refreshDefects();
};

// 状态变更处理
const handleStatusChange = (newStatus: string) => {
  selectedStatus.value = newStatus || undefined;
  pagination.value.page = 1;
  refreshDefects();
};

// 字段更新处理
const handleFieldUpdate = async (defect: Defect, field: string, value: string) => {
  try {
    loading.value = true;
    
    // 构建更新数据
    const updated_ata: any = {
      [field]: value
    };
    
    // 调用API更新缺陷
    const response = await updateDefectApi(defect.id, updated_ata);
    
    if (response && response.data) {
      // 更新本地数据
      const index = defects.value.findIndex(d => d.id === defect.id);
      if (index !== -1) {
        defects.value[index] = { ...defects.value[index], [field]: value };
      }
      
      const fieldNames: Record<string, string> = {
        status: '状态',
        priority: '优先级',
        severity: '严重程度'
      };
      
      ElMessage.success(defectErrorHandler.update.success());
      await loadStatistics(); // 重新加载统计数据
    }
  } catch (error) {
    console.error(`${field}更新失败:`, error);
    ElMessage.error(defectErrorHandler.update.failed());
    
    // 恢复原值
    await refreshDefects();
  } finally {
    loading.value = false;
  }
};

const handleStatusChangeRequest = async (defect: Defect, newStatus: DefectStatus, reason?: string) => {
  try {
    loading.value = true;
    const response = await changeDefectStatus(defect.id, {
      status: newStatus,
      reason: reason || ''
    });
    
    if (response && response.data) {
      // 更新本地数据
      const index = defects.value.findIndex(d => d.id === defect.id);
      if (index !== -1) {
        defects.value[index] = { ...defects.value[index], status: newStatus };
      }
      
      ElMessage.success(defectErrorHandler.update.success());
      await loadStatistics(); // 重新加载统计数据
    }
  } catch (error) {
    console.error('状态更新失败:', error);
    ElMessage.error(defectErrorHandler.update.failed());
  } finally {
    loading.value = false;
  }
};

// 用户搜索关键词
const userSearchKeyword = ref('');

// 筛选用户列表
const filteredUsers = computed(() => {
  if (!userSearchKeyword.value.trim()) {
    return users.value;
  }
  
  const keyword = userSearchKeyword.value.toLowerCase().trim();
  return users.value.filter(user => {
    const name = (user.name || user.username || '').toLowerCase();
    const username = (user.username || '').toLowerCase();
    
    return name.includes(keyword) || username.includes(keyword);
  });
});

// 获取用户名首字母函数已在下方定义

// 分配缺陷方法
const assignDefect = async (defect: Defect, userId: string) => {
  try {
    const user = users.value.find(u => u.id === userId);
    const userName = user?.name || user?.username || '未知用户';
    
    await ElMessageBox.confirm(
      `确定要将缺陷"${defect.title}"分配给 ${userName} 吗？`,
      '分配缺陷确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    // 调用专门的分配缺陷API接口
    await assignDefectApi(defect.id, userId);
    ElMessage.success(defectErrorHandler.assign.success());
    
    // 刷新缺陷列表
    await refreshDefects();
    await loadStatistics();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('分配缺陷失败:', error);
      ElMessage.error(defectErrorHandler.assign.failed());
    }
  }
};

// 更新处理人方法
const updateHandler = async (defect: Defect, userId: string | null) => {
  try {
    if (userId === 'null') {
      userId = null;
    }
    
    const user = userId ? users.value.find(u => u.id === userId) : null;
    const userName = user?.name || user?.username || '未知用户';
    
    const message = userId 
      ? `确定要将缺陷"${defect.title}"的处理人设置为 ${userName} 吗？`
      : `确定要清除缺陷"${defect.title}"的处理人吗？`;
    
    await ElMessageBox.confirm(
      message,
      '更新处理人确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    // 调用API更新处理人
    await updateDefectApi(defect.id, { handler_id: userId });
    ElMessage.success(defectErrorHandler.update.success());
    
    // 刷新缺陷列表
    await refreshDefects();
    await loadStatistics();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('更新处理人失败:', error);
      ElMessage.error(defectErrorHandler.update.failed());
    }
  }
};

// 更新验证人方法
const updateVerifier = async (defect: Defect, userId: string | null) => {
  try {
    if (userId === 'null') {
      userId = null;
    }
    
    const user = userId ? users.value.find(u => u.id === userId) : null;
    const userName = user?.name || user?.username || '未知用户';
    
    const message = userId 
      ? `确定要将缺陷"${defect.title}"的验证人设置为 ${userName} 吗？`
      : `确定要清除缺陷"${defect.title}"的验证人吗？`;
    
    await ElMessageBox.confirm(
      message,
      '更新验证人确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    // 调用API更新验证人
    await updateDefectApi(defect.id, { verifier_id: userId });
    ElMessage.success(defectErrorHandler.update.success());
    
    // 刷新缺陷列表
    await refreshDefects();
    await loadStatistics();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('更新验证人失败:', error);
      ElMessage.error(defectErrorHandler.update.failed());
    }
  }
};

// 分配处理
const handleAssign = (defect: Defect) => {
  // 使用下拉菜单方式分配，不直接调用assignDefect
  // assignDefect现在需要userId参数，将在模板中通过dropdown调用
};

// 创建缺陷处理
const handleCreateDefect = async (defectData: any) => {
  const now = Date.now();
  
  // 防止重复提交：检查状态和时间间隔
  if (submitting.value || (now - lastCreateTime.value < 1000)) {
    console.log('防止重复创建:', { submitting: submitting.value, timeDiff: now - lastCreateTime.value });
    return;
  }
  
  lastCreateTime.value = now;
  
  try {
    submitting.value = true;
    await createDefectApi(defectData);
    ElMessage.success(defectErrorHandler.create.success());
    showCreateDialog.value = false;
    await refreshDefects();
    await loadStatistics();
  } catch (error) {
    console.error('创建缺陷失败:', error);
    ElMessage.error(defectErrorHandler.create.failed());
  } finally {
    submitting.value = false;
  }
};

// 编辑缺陷处理
const handleEditDefect = async (defectData: any) => {
  const now = Date.now();
  
  // 防止重复提交：检查状态和时间间隔
  if (submitting.value || (now - lastEditTime.value < 1000)) {
    console.log('防止重复编辑:', { submitting: submitting.value, timeDiff: now - lastEditTime.value });
    return;
  }
  
  lastEditTime.value = now;
  
  try {
    submitting.value = true;
    await updateDefectApi(defectData.id, defectData);
    ElMessage.success(defectErrorHandler.update.success());
    showCreateDialog.value = false;
    await refreshDefects();
    await loadStatistics();
  } catch (error) {
    console.error('更新缺陷失败:', error);
    ElMessage.error(defectErrorHandler.update.failed());
  } finally {
    submitting.value = false;
  }
};

// 对话框关闭处理
const handleDialogClose = () => {
  editingDefect.value = null;
};

const handleDetailClose = () => {
  selectedDefect.value = null;
  detailMode.value = 'view';
};

// 导出缺陷
const exportDefects = async () => {
  try {
    loading.value = true;
    
    // 构建导出参数
    const exportParams = {
      project_id: selectedProject.value || undefined,
      status: selectedStatus.value || undefined,
      priority: selectedPriority.value || undefined,
      search: searchQuery.value || undefined
    };
    
    // TODO: 调用导出API
    // const response = await exportDefectsApi(exportParams);
    
    ElMessage.success('导出功能开发中...');
  } catch (error) {
    console.error('导出失败:', error);
    ElMessage.error('导出失败');
  } finally {
    loading.value = false;
  }
};

// 分页处理
const handlePageChange = (page: number) => {
  pagination.value.page = page;
  refreshDefects();
};

const handleSizeChange = (size: number) => {
  pagination.value.limit = size;
  pagination.value.page = 1;
  refreshDefects();
};

// 搜索处理
const handleSearch = async () => {
  if (!searchQuery.value.trim()) {
    handleSearchReset();
    return;
  }
  
  try {
    loading.value = true;
    // 在本地数据中搜索
    const results = defects.value.filter(defect => 
      defect.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      defect.description?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      defect.id.toString().includes(searchQuery.value)
    );
    
    handleSearchResults(results);
  } catch (error) {
    console.error('搜索失败:', error);
    ElMessage.error(defectErrorHandler.search.failed());
  } finally {
    loading.value = false;
  }
};

// 筛选处理
const handleProjectChange = () => {
  console.log('项目筛选:', selectedProject.value);
  pagination.value.page = 1; // 重置到第一页
  refreshDefects();
};

const handleStatusFilter = () => {
  console.log('状态筛选:', selectedStatus.value);
  pagination.value.page = 1; // 重置到第一页
  refreshDefects();
};

const handlePriorityChange = () => {
  console.log('优先级筛选:', selectedPriority.value);
  pagination.value.page = 1; // 重置到第一页
  refreshDefects();
};


// 更新统计数据
const updateStatistics = async () => {
  try {
    const response = await getDefectStatistics();
    if (response && response.data) {
      statistics.value = response.data;
    }
  } catch (error) {
    console.error('获取统计数据失败:', error);
    ElMessage.error(defectErrorHandler.general.loadFailed());
  }
};

// 初始化数据
const initializeData = async () => {
  await Promise.all([
    loadProjects(),
    loadUsers(),
    refreshDefects(),
    loadStatistics()
  ]);
};

// 快速筛选处理
const handleQuickFilter = (tag: any, value: string) => {
  // 清除其他筛选条件
  clearAllFilters();
  
  if (tag.key === 'status') {
    // 对于状态筛选，我们需要特殊处理多状态情况
    const statusValues = tag.value.split(',');
    if (statusValues.length === 1) {
      // 单个状态，直接设置
      selectedStatus.value = statusValues[0];
      multipleStatusFilter.value = []; // 清空多状态筛选
    } else {
      // 多个状态，使用multipleStatusFilter来支持多状态筛选
      multipleStatusFilter.value = statusValues;
      selectedStatus.value = undefined; // 清空单状态筛选
    }
  } else if (tag.key === 'priority') {
    selectedPriority.value = tag.value.split(',');
  } else if (tag.key === 'severity') {
    selectedSeverity.value = tag.value.split(',');
  } else if (tag.key === 'assignee') {
    if (tag.value === 'me') {
      onlyMyDefects.value = true;
    } else if (tag.value === 'unassigned') {
      onlyUnassigned.value = true;
    }
  }
  
  applyFilters();
};

// 清空所有筛选条件
const clearAllFilters = () => {
  searchQuery.value = '';
  selectedProject.value = '';
  selectedStatus.value = undefined;
  multipleStatusFilter.value = [];
  selectedPriority.value = [];
  selectedSeverity.value = [];
  selectedAssignee.value = '';
  selectedHandler.value = '';
  selectedVerifier.value = '';
  dateRange.value = null;
  onlyMyDefects.value = false;
  onlyOverdue.value = false;
  onlyUnassigned.value = false;
};

// 重置筛选
const resetFilters = () => {
  clearAllFilters();
  refreshDefects();
};

// 应用筛选
const applyFilters = () => {
  // 这里可以调用API或本地筛选逻辑
  refreshDefects();
};

// 保存筛选条件
const saveFilters = () => {
  const filterConfig = {
    searchQuery: searchQuery.value,
    selectedProject: selectedProject.value,
    selectedStatus: selectedStatus.value,
    multipleStatusFilter: multipleStatusFilter.value,
    selectedPriority: selectedPriority.value,
    selectedSeverity: selectedSeverity.value,
    selectedAssignee: selectedAssignee.value,
    selectedHandler: selectedHandler.value,
    selectedVerifier: selectedVerifier.value,
    dateRange: dateRange.value,
    onlyMyDefects: onlyMyDefects.value,
    onlyOverdue: onlyOverdue.value,
    onlyUnassigned: onlyUnassigned.value
  };
  
  // 保存到本地存储
  localStorage.setItem('defect-list-filters', JSON.stringify(filterConfig));
  ElMessage.success('筛选条件已保存');
};

// 加载保存的筛选条件
const loadSavedFilters = () => {
  try {
    const saved = localStorage.getItem('defect-list-filters');
    if (saved) {
      const filterConfig = JSON.parse(saved);
      searchQuery.value = filterConfig.searchQuery || '';
      selectedProject.value = filterConfig.selectedProject || '';
      // 兼容旧的数组格式，取第一个值
      selectedStatus.value = Array.isArray(filterConfig.selectedStatus) 
        ? filterConfig.selectedStatus[0] 
        : filterConfig.selectedStatus || undefined;
      multipleStatusFilter.value = filterConfig.multipleStatusFilter || [];
      selectedPriority.value = filterConfig.selectedPriority || [];
      selectedSeverity.value = filterConfig.selectedSeverity || [];
      selectedAssignee.value = filterConfig.selectedAssignee || '';
      selectedHandler.value = filterConfig.selectedHandler || '';
      selectedVerifier.value = filterConfig.selectedVerifier || '';
      dateRange.value = filterConfig.dateRange || null;
      onlyMyDefects.value = filterConfig.onlyMyDefects || false;
      onlyOverdue.value = filterConfig.onlyOverdue || false;
      onlyUnassigned.value = filterConfig.onlyUnassigned || false;
      
      ElMessage.success('已加载保存的筛选条件');
      applyFilters();
    }
  } catch (error) {
    console.error('加载筛选条件失败:', error);
  }
};

// 切换高级筛选面板
const toggleAdvancedFilter = () => {
  showAdvancedFilter.value = !showAdvancedFilter.value;
};

// 获取筛选标签的激活状态类型
const getActiveFilterType = (key: string, value: string) => {
  if (isFilterActive(key, value)) {
    return 'primary';
  }
  return '';
};

// 检查筛选是否激活
const isFilterActive = (key: string, value: string) => {
  if (key === 'status') {
    // 检查单状态筛选或多状态筛选
    if (selectedStatus.value) {
      return value.split(',').includes(selectedStatus.value);
    } else if (multipleStatusFilter.value.length > 0) {
      // 检查多状态筛选是否与快速筛选标签匹配
      const tagStatuses = value.split(',');
      return tagStatuses.every(status => multipleStatusFilter.value.includes(status)) &&
             multipleStatusFilter.value.every(status => tagStatuses.includes(status));
    }
    return false;
  } else if (key === 'priority') {
    return value.split(',').some(v => selectedPriority.value.includes(v));
  } else if (key === 'severity') {
    return value.split(',').some(v => selectedSeverity.value.includes(v));
  } else if (key === 'assignee') {
    if (value === 'me') {
      return onlyMyDefects.value;
    } else if (value === 'unassigned') {
      return onlyUnassigned.value;
    }
  }
  return false;
};

// 保存当前筛选条件
const saveCurrentFilter = () => {
  saveFilters();
};

// 处理严重程度变化
const handleSeverityChange = (value: string | string[]) => {
  selectedSeverity.value = Array.isArray(value) ? value : (value ? [value] : []);
  applyFilters();
};

// 搜索用户方法
const searchUsers = (query: string) => {
  userSearchKeyword.value = query;
};

// 处理当前责任人变化
const handleAssigneeChange = (value: string) => {
  selectedAssignee.value = value;
  applyFilters();
};

// 处理处理人变化
const handleHandlerChange = (value: string) => {
  selectedHandler.value = value;
  applyFilters();
};

// 处理验证人变化
const handleVerifierChange = (value: string) => {
  selectedVerifier.value = value;
  applyFilters();
};

// 处理日期范围变化
const handleDateRangeChange = (value: [Date, Date] | null) => {
  dateRange.value = value;
  applyFilters();
};

// 处理我的缺陷变化
const handleMyDefectsChange = (value: boolean) => {
  onlyMyDefects.value = value;
  applyFilters();
};

// 处理逾期缺陷变化
const handleOverdueChange = (value: boolean) => {
  onlyOverdue.value = value;
  applyFilters();
};

// 处理未分配缺陷变化
const handleUnassignedChange = (value: boolean) => {
  onlyUnassigned.value = value;
  applyFilters();
};



// 统计筛选
const handleStatsFilter = (filter: string) => {
  console.log('统计筛选:', filter);
  
  // 重置其他筛选条件
  selectedProject.value = '';
  selectedPriority.value = [];
  searchQuery.value = '';
  
  if (filter === '') {
    // 显示全部缺陷
    selectedStatus.value = undefined;
  } else if (filter === 'new,assigned,in_progress,reopened') {
    // 待处理缺陷 - 取第一个状态
    selectedStatus.value = 'new';
  } else if (filter === 'resolved,verified,closed') {
    // 已解决缺陷 - 取第一个状态
    selectedStatus.value = 'resolved';
  } else if (filter === 'overdue') {
    // 逾期缺陷 - 筛选逾期的缺陷
    selectedStatus.value = undefined;
    // TODO: 添加逾期缺陷的筛选逻辑
  }
  
  pagination.value.page = 1;
  refreshDefects();
};

// 选择处理
const handleSelectionChange = (selection: Defect[]) => {
  selectedDefects.value = selection.map(defect => defect.id);
};

const handleCardSelection = (defectId: string, checked: boolean) => {
  if (checked) {
    if (!selectedDefects.value.includes(defectId)) {
      selectedDefects.value.push(defectId);
    }
  } else {
    const index = selectedDefects.value.indexOf(defectId);
    if (index > -1) {
      selectedDefects.value.splice(index, 1);
    }
  }
};

// 卡片操作处理
const handleCardAction = (command: string, defect: Defect) => {
  switch (command) {
    case 'view':
      viewDefect(defect);
      break;
    case 'edit':
      handleEdit(defect);
      break;
    case 'assign':
      handleAssign(defect);
      break;
    case 'copy':
      ElMessage.info('复制功能开发中...');
      break;
    case 'delete':
      handleDelete(defect);
      break;
  }
};

// 跳转到个人缺陷看板
const goToPersonalDefectDashboard = () => {
  router.push('/personal-defects');
};

// 常量定义
const defectStatuses = [
  { label: '新建', value: 'new' },
  { label: '已分配', value: 'assigned' },
  { label: '处理中', value: 'in_progress' },
  { label: '已解决', value: 'resolved' },
  { label: '已验证', value: 'verified' },
  { label: '已关闭', value: 'closed' },
  { label: '重新打开', value: 'reopened' }
];

const defectPriorities = [
  { label: '最低', value: 'lowest' },
  { label: '低', value: 'low' },
  { label: '中', value: 'medium' },
  { label: '高', value: 'high' },
  { label: '紧急', value: 'critical' }
];

const defectSeverities = [
  { label: '轻微', value: 'trivial' },
  { label: '次要', value: 'minor' },
  { label: '主要', value: 'major' },
  { label: '重要', value: 'important' },
  { label: '严重', value: 'critical' },
  { label: '紧急', value: 'urgent' },
  { label: '阻塞', value: 'blocker' }
];

// 使用统一的常量函数
const getStatusType = getDefectStatusTagType;
const getStatusLabel = getDefectStatusLabel;
const getPriorityType = getDefectPriorityTagType;
const getPriorityLabel = getDefectPriorityLabel;
const getSeverityLabel = getDefectSeverityLabel;
const getSeverityType = getDefectSeverityTagType;

// 处理严重程度点击事件
const handleSeverityClick = (row: any) => {
  // 可以在这里添加严重程度编辑逻辑，比如弹出选择框
  console.log('点击严重程度:', row.severity);
};

const getpermission_name = (projectId: string | undefined) => {
  if (!projectId) return '未知项目';
  const project = projects.value.find(p => p.id === projectId);
  return project?.name || '未知项目';
};

const getUserName = (userId: string | undefined) => {
  if (!userId) return '未知用户';
  const user = users.value.find(u => u.id === userId);
  return user?.name || user?.username || '未知用户';
};

const getUserAvatar = (userId: string | undefined) => {
  if (!userId) return '';
  const user = users.value.find(u => u.id === userId);
  return user ? resolveAvatarUrl(user as any) : '';
};

const getUserInitial = (userName: string) => {
  if (!userName || userName === '未知用户') return '?';
  return userName.charAt(0).toUpperCase();
};

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

// 检查是否逾期
const isOverdue = (due_date: string | null | undefined) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

// 格式化截止日期
const formatdue_date = (due_date: string | null | undefined) => {
  if (!due_date) return '未设置';
  const date = new Date(due_date);
  return date.toLocaleString('zh-CN');
};

// 获取表格行的样式类名
const getRowClassName = ({ row }: { row: any }) => {
  if (isOverdue(row.due_date)) {
    return 'overdue-row';
  }
  return '';
};

// 刷新缺陷列表
const refreshDefects = async () => {
  try {
    loading.value = true;
    console.log('刷新缺陷列表');

    if (!checkAuthStatus()) {
      throw new Error('认证状态无效');
    }

    // 构建筛选参数
    const filterParams: any = {
      page: pagination.value.page,
      limit: pagination.value.limit
    };

    // 添加筛选条件
    if (searchQuery.value) {
      filterParams.search = searchQuery.value;
    }
    if (selectedProject.value) {
      filterParams.project_id = selectedProject.value;
    }
    if (selectedStatus.value) {
      filterParams.status = selectedStatus.value;
    }
    // 支持多状态筛选的特殊参数
    if (multipleStatusFilter.value && multipleStatusFilter.value.length > 0) {
      filterParams.status = multipleStatusFilter.value;
    }
    if (selectedPriority.value && selectedPriority.value.length > 0) {
      filterParams.priority = selectedPriority.value;
    }
    if (selectedSeverity.value && selectedSeverity.value.length > 0) {
      filterParams.severity = selectedSeverity.value;
    }
    if (selectedAssignee.value) {
      filterParams.assignee_id = selectedAssignee.value;
    }
    if (selectedHandler.value) {
      filterParams.handler_id = selectedHandler.value;
    }
    if (selectedVerifier.value) {
      filterParams.verifier_id = selectedVerifier.value;
    }
    if (dateRange.value && dateRange.value.length === 2) {
      filterParams.start_date = dateRange.value[0];
      filterParams.end_date = dateRange.value[1];
    }
    if (onlyMyDefects.value) {
      filterParams.only_my_defects = true;
    }
    if (onlyOverdue.value) {
      filterParams.only_overdue = true;
    }
    if (onlyUnassigned.value) {
      filterParams.only_unassigned = true;
    }

    console.log('筛选参数:', filterParams);

    const response = await getDefectsPagination(filterParams);
    console.log('缺陷列表响应:', response);

    if (response && typeof response === 'object' && 'code' in response && (Number(response.code) === 200) && response.data) {
      const data = response.data;
      if (data.records && Array.isArray(data.records)) {
        defects.value = data.records.map((defect: any) => ({
          ...defect,
          id: String(defect.id), // 确保ID始终为字符串，避免大数精度问题
          project_id: defect.project_id ? String(defect.project_id) : undefined,
          moduleId: defect.moduleId ? String(defect.moduleId) : undefined,
          reporterId: String(defect.reporterId),
          assignee_id: defect.assignee_id ? String(defect.assignee_id) : undefined,
          handler_id: defect.handler_id ? String(defect.handler_id) : undefined,
          verifier_id: defect.verifier_id ? String(defect.verifier_id) : undefined,
          createdBy: String(defect.createdBy),
          updatedBy: String(defect.updatedBy)
        }));
        pagination.value.total = data.total || 0;
      } else {
        console.warn('未识别的缺陷数据格式:', data);
        defects.value = [];
        pagination.value.total = 0;
      }
    } else {
      console.warn('未识别的缺陷数据格式:', response);
      defects.value = [];
      pagination.value.total = 0;
    }
  } catch (error: any) {
    console.error('获取缺陷列表失败:', error);
    handleApiError(error);
    defects.value = [];
    pagination.value.total = 0;
  } finally {
    loading.value = false;
  }
};

// 加载统计数据
const loadStatistics = async () => {
  try {
    const response = await getDefectStatistics();
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      
      // 如果后端返回的是新的数据格式（total_count、unresolved_count等）
      if (data && typeof data === 'object' && 'total_count' in data) {
        const backendData = data as unknown as BackendDefectStatistics;
        // 映射新的数据格式到现有的统计结构
        statistics.value = {
          ...statistics.value,
          total: backendData.total_count || 0,
          openDefects: backendData.unresolved_count || 0,
          resolvedDefects: backendData.resolved_count || 0,
          overdueDefects: backendData.overdue_count || 0
        };
      } else {
        // 使用原有的数据格式
        statistics.value = data as DefectStatistics;
      }
    }
  } catch (error) {
    console.error('获取统计数据失败:', error);
  }
};

// 加载项目列表
const loadProjects = async () => {
  try {
    const response = await getProjects({
      limit: 1000 // 获取足够多的项目用于下拉选择
    });
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      if (data && typeof data === 'object' && 'records' in data && Array.isArray(data.records)) {
        projects.value = data.records;
      } else if (Array.isArray(data)) {
        projects.value = data;
      }
    } else if (Array.isArray(response)) {
      projects.value = response;
    }
  } catch (error) {
    console.error('获取项目列表失败:', error);
    ElMessage.error(defectErrorHandler.general.loadFailed());
    projects.value = [];
  }
};

// 加载用户列表
const loadUsers = async () => {
  try {
    const response = await getUsersPagination({
      page: 1,
      limit: 1000 // 获取足够多的用户用于分配选择
    });
    console.log('用户列表响应:', response);
    
    if (response && typeof response === 'object' && 'code' in response && (Number(response.code) === 200) && response.data) {
      const data = response.data;
      if (data.records && Array.isArray(data.records)) {
        users.value = data.records.map((u: any) => ({ ...u, avatar: resolveAvatarUrl(u as any) }));
        console.log('成功加载用户列表:', users.value.length, '个用户');
      } else {
        console.warn('用户数据格式不正确:', data);
        users.value = [];
      }
    } else if (Array.isArray(response)) {
      users.value = (response as any[]).map((u: any) => ({ ...u, avatar: resolveAvatarUrl(u as any) }));
    } else {
      console.warn('未识别的用户数据格式:', response);
      users.value = [];
    }
  } catch (error) {
    console.error('获取用户列表失败:', error);
    ElMessage.error(defectErrorHandler.general.loadFailed());
    users.value = [];
  }
};

const { checkAuthStatus } = useAuthGuard();

// 处理API错误
const handleApiError = (error: any) => {
  console.error('API错误:', error);
  if (error.response?.status === 401) {
    ElMessage.error(defectErrorHandler.auth.unauthorized());
    clearAuth();
  } else if (error.response?.status === 403) {
    ElMessage.error(defectErrorHandler.auth.forbidden());
  } else {
    ElMessage.error(defectErrorHandler.general.loadFailed());
  }
};

// 生命周期
onMounted(async () => {
  if (!checkAuthStatus()) {
    console.warn('认证检查失败，跳过数据加载');
    return;
  }

  await Promise.all([
    refreshDefects(),
    loadStatistics(),
    loadProjects(),
    loadUsers()
  ]);
});
</script>

<style scoped lang="less">
@import '@/styles/defects/DefectsPage.less';
@import '@/styles/defects/defect-search.less';
</style>