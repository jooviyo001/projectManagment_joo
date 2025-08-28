<template>
  <el-drawer
    v-model="drawerVisible"
    :title="getDrawerTitle()"
    size="60%"
    :close-on-click-modal="true"
    @close="handleClose"
  >
    <div v-if="props.mode === 'create' || defect" class="defect-detail">
      <!-- 头部操作区 -->
      <div class="detail-header">
        <div class="header-left" v-if="props.mode !== 'create'">
          <el-tag 
            :type="getStatusTagType(defect?.status || 'new')"
            size="large"
            class="status-tag"
          >
            {{ getStatusLabel(defect?.status || 'new') }}
          </el-tag>
          <el-tag 
            :type="getPriorityTagType(defect?.priority || 'medium')"
            size="large"
            class="priority-tag"
          >
            {{ getPriorityLabel(defect?.priority || 'medium') }}
          </el-tag>
          <el-tag 
            :type="getSeverityTagType(defect?.severity || 'minor')"
            size="large"
            class="severity-tag"
          >
            {{ getSeverityLabel(defect?.severity || 'minor') }}
          </el-tag>
        </div>
        
        <div class="header-right">
          <!-- 查看模式 -->
          <template v-if="props.mode === 'view'">
            <el-button
              v-if="canEdit"
              type="primary"
              :icon="Edit"
              @click="enterEditMode"
            >
              编辑
            </el-button>
            <el-dropdown @command="handleCommand">
              <el-button type="default" :icon="MoreFilled">
                更多操作
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="copy" :icon="CopyDocument">
                    复制链接
                  </el-dropdown-item>
                  <el-dropdown-item 
                    command="delete" 
                    :icon="Delete"
                    v-if="canDelete"
                    divided
                  >
                    删除
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          
          <!-- 编辑/创建模式 -->
          <template v-else>
            <el-button
              type="success"
              :loading="saving || props.submitting"
              :disabled="saving || props.submitting"
              @click.prevent.stop="saveChanges"
            >
              {{ props.mode === 'create' ? '创建' : '保存' }}
            </el-button>
            <el-button
              :disabled="props.submitting"
              @click="cancelEdit"
            >
              取消
            </el-button>
          </template>
        </div>
      </div>

      <!-- 基本信息 -->
      <el-card class="info-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
          </div>
        </template>
        
        <!-- 查看模式 -->
        <el-descriptions v-if="props.mode === 'view'" :column="2" border>
          <el-descriptions-item label="缺陷ID">
            <el-tag type="info">{{ defect?.id || '无' }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="所属项目">
            <el-link type="primary">{{ defect?.project_name || '无' }}</el-link>
          </el-descriptions-item>
          <el-descriptions-item label="缺陷类型">
            {{ defect?.type ? getTypeLabel(defect.type) : '无' }}  
            <el-tag 
              v-if="defect?.type"
              :type="getTypeTagType(defect.type)"
              size="small"
            >
              {{ getTypeLabel(defect.type) }}
            </el-tag>
            <span v-else>无</span>
          </el-descriptions-item>
          <el-descriptions-item label="缺陷来源">
            {{ defect?.source ? getSourceLabel(defect.source) : '无' }}
            <el-tag 
              v-if="defect?.source"
              :type="getSourceTagType(defect.source)"
              size="small"
            >
              {{ getSourceLabel(defect.source) }}
            </el-tag>
            <span v-else>无</span>
          </el-descriptions-item>
          <el-descriptions-item label="报告人">
            <UserDisplay 
              :name="defect?.reporter_name || '未知用户'"
              :avatar="defect?.reporter_avatar"
              :avatar-size="24"
              :compact="true"
            />
          </el-descriptions-item>
          <el-descriptions-item label="指派给">
            <UserDisplay 
              v-if="defect?.assignee_name"
              :name="defect?.assignee_name || '未知用户'"
              :avatar="defect?.assignee_avatar"
              :avatar-size="24"
              :compact="true"
            />
            <el-text type="info" v-else>未分配</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="处理人">
            <UserDisplay 
              v-if="defect?.handler_name"
              :name="defect?.handler_name || '未知用户'"
              :avatar="defect?.handler_avatar"
              :avatar-size="24"
              :compact="true"
            />
            <el-text type="info" v-else>未分配</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="验证人">
            <UserDisplay 
              v-if="defect?.verifier_name"
              :name="defect?.verifier_name || '未知用户'"
              :avatar="defect?.verifier_avatar"
              :avatar-size="24"
              :compact="true"
            />
            <el-text type="info" v-else>未分配</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDate(defect?.created_at || '无') }}

          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDate(defect?.updated_at || '无') }}
          </el-descriptions-item>
          <el-descriptions-item label="截止时间" v-if="defect?.due_date">
            <el-text 
              :type="isOverdue(defect?.due_date || '无') ? 'danger' : 'primary'"
            >
              {{ formatDate(defect?.due_date || '无') }}
              <el-tag 
                type="danger" 
                size="small" 
                v-if="isOverdue(defect?.due_date || '无')" 
              >
                已逾期
              </el-tag>
            </el-text>
          </el-descriptions-item>
          <el-descriptions-item label="版本" v-if="defect?.version">
            <el-tag type="info" size="small">{{ defect.version }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="浏览器" v-if="defect?.browser">
            {{ defect.browser }}
          </el-descriptions-item>
          <el-descriptions-item label="操作系统" v-if="defect?.os">
            {{ defect.os }}
          </el-descriptions-item>
          <el-descriptions-item label="父缺陷" v-if="defect?.parent_id">
            <el-link type="primary">{{ defect?.parent_id }}</el-link>
          </el-descriptions-item>
          <el-descriptions-item label="标签" v-if="defect?.tags?.length">
            <div class="tags-container">
              <el-tag
                v-for="tag in defect.tags"
                :key="tag"
                size="small"
                class="tag-item"
              >
                {{ tag }}
              </el-tag>
            </div>
          </el-descriptions-item>
        </el-descriptions>
        
        <!-- 编辑/创建模式 -->
        <el-form
          v-if="props.mode === 'edit' || props.mode === 'create'"
          ref="editFormRef"
          :model="editForm"
          :rules="editRules"
          label-width="100px"
          class="edit-form"
        >
          <el-row :gutter="20">
            <el-col :span="24">
              <el-form-item label="缺陷标题" prop="title">
                <el-input
                  v-model="editForm.title"
                  placeholder="请输入缺陷标题"
                  maxlength="200"
                  show-word-limit
                />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="所属项目" prop="project_id">
                <el-select
                  v-model="editForm.project_id"
                  placeholder="请选择项目"
                  filterable
                  style="width: 100%"
                >
                  <el-option
                    v-for="project in projects"
                    :key="project.id"
                    :label="project.name"
                    :value="project.id"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="12">
              <el-form-item label="缺陷类型" prop="type">
                <el-select
                  v-model="editForm.type"
                  placeholder="请选择缺陷类型"
                  style="width: 100%"
                >
                  <el-option
                    v-for="type in typeOptions"
                    :key="type.value"
                    :label="type.label"
                    :value="type.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="优先级" prop="priority">
                <el-select
                  v-model="editForm.priority"
                  placeholder="请选择优先级"
                  style="width: 100%"
                >
                  <el-option
                    v-for="priority in priorityOptions"
                    :key="priority.value"
                    :label="priority.label"
                    :value="priority.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="8">
              <el-form-item label="严重程度" prop="severity">
                <el-select
                  v-model="editForm.severity"
                  placeholder="请选择严重程度"
                  style="width: 100%"
                >
                  <el-option
                    v-for="severity in severityOptions"
                    :key="severity.value"
                    :label="severity.label"
                    :value="severity.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="8">
              <el-form-item label="缺陷来源" prop="source">
                <el-select
                  v-model="editForm.source"
                  placeholder="请选择缺陷来源"
                  style="width: 100%"
                >
                  <el-option
                    v-for="source in sourceOptions"
                    :key="source.value"
                    :label="source.label"
                    :value="source.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="指派给">
                <el-select
                  v-model="editForm.assignee_id"
                  placeholder="请选择指派人"
                  filterable
                  clearable
                  style="width: 100%"
                >
                  <el-option
                    v-for="user in users"
                    :key="user.id"
                    :label="user.name"
                    :value="user.id"
                  >
                    <UserDisplay
                      :name="user.name"
                      :avatar="user.avatar"
                      :avatar-size="24"
                      :compact="true"
                      :show-role="false"
                      :show-department_name="false"
                    />
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="8">
              <el-form-item label="处理人">
                <el-select
                  v-model="editForm.handler_id"
                  placeholder="请选择处理人"
                  filterable
                  clearable
                  style="width: 100%"
                >
                  <el-option
                    v-for="user in users"
                    :key="user.id"
                    :label="user.name"
                    :value="user.id"
                  >
                    <UserDisplay
                      :name="user.name"
                      :avatar="user.avatar"
                      :avatar-size="24"
                      :compact="true"
                      :show-role="false"
                      :show-department_name="false"
                    />
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
            
            <el-col :span="8">
              <el-form-item label="验证人">
                <el-select
                  v-model="editForm.verifier_id"
                  placeholder="请选择验证人"
                  filterable
                  clearable
                  style="width: 100%"
                >
                  <el-option
                    v-for="user in users"
                    :key="user.id"
                    :label="user.name"
                    :value="user.id"
                  >
                    <UserDisplay
                      :name="user.name"
                      :avatar="user.avatar"
                      :avatar-size="24"
                      :compact="true"
                      :show-role="false"
                      :show-department_name="false"
                    />
                  </el-option>
                </el-select>
              </el-form-item>
            </el-col>
            
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="24">
              <el-form-item label="截止时间">
                <el-date-picker
                  v-model="editForm.due_date"
                  type="datetime"
                  placeholder="请选择截止时间"
                  style="width: 100%"
                  format="YYYY-MM-DD HH:mm:ss"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  :default-time="new Date(2000, 1, 1, 18, 0, 0)"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <!-- 详细描述 -->
      <el-card class="info-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span>详细描述</span>
          </div>
        </template>
        
        <!-- 查看模式 -->
        <div v-if="props.mode === 'view'" class="description-content">
          <div class="description-section">
            <h4>缺陷描述</h4>
            <div class="content-text" v-html="defect?.description"></div>
          </div>
          
          <div class="description-section" v-if="getStepsToReproduce(defect?.steps_to_reproduce)?.length">
            <h4>重现步骤</h4>
            <ol class="steps-list">
              <li 
                v-for="(step, index) in getStepsToReproduce(defect?.steps_to_reproduce)" 
                :key="index"
              >
                {{ step }}
              </li>
            </ol>
          </div>
          <div class="description-section" v-if="defect?.expected_result">
            <h4>期望结果</h4>
            <div class="content-text">{{ defect.expected_result }}</div>
          </div>
          <div class="description-section" v-if="defect?.actual_result">
            <h4>实际结果</h4>
            <div class="content-text">{{ defect?.actual_result }}</div>
          </div>
          
          <div class="description-section" v-if="defect?.environment">

            <h4>环境信息</h4>
            <div class="content-text">{{ defect?.environment }}</div> 

          </div>
          
          <div class="description-section" v-if="defect?.resolution">
            <h4>解决方案</h4>
            <div class="content-text">{{ defect?.resolution || '无' }}</div>
          </div>
        </div>
        
        <!-- 编辑/创建模式 -->
        <el-form
          v-if="props.mode === 'edit' || props.mode === 'create'"
          ref="descriptionFormRef"
          :model="editForm"
          label-width="100px"
          class="description-form"
        >
          <el-form-item label="缺陷描述" prop="description">
            <RichTextEditor
              v-model="editForm.description"
              placeholder="请输入缺陷描述"
              height="200px"
            />
          </el-form-item>
          
          <el-form-item label="重现步骤">
            <div class="steps-editor">
              <div 
                v-for="(step, index) in editForm.steps_to_reproduce" 
                :key="index"
                class="step-item"
              >
                <el-input
                  v-model="editForm.steps_to_reproduce[index]"
                  placeholder="请输入步骤"
                  class="step-input"
                />
                <el-button
                  type="danger"
                  size="small"
                  :icon="Delete"
                  @click="removeStep(index)"
                  v-if="editForm.steps_to_reproduce.length > 1"
                />
              </div>
              <el-button
                type="primary"
                size="small"
                @click="addStep"
              >
                添加步骤
              </el-button>
            </div>
          </el-form-item>
          
          <el-form-item label="期望结果" prop="expected_result">
            <el-input
              v-model="editForm.expected_result"
              type="textarea"
              :rows="3"
              placeholder="请输入期望结果"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
          
          <el-form-item label="实际结果" prop="actual_result">
            <el-input
              v-model="editForm.actual_result"
              type="textarea"
              :rows="3"
              placeholder="请输入实际结果"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
          
          <el-form-item label="环境信息" prop="environment">
            <el-input
              v-model="editForm.environment"
              type="textarea"
              :rows="3"
              placeholder="请输入环境信息"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
          
          <el-form-item label="解决方案" prop="resolution">
            <el-input
              v-model="editForm.resolution"
              type="textarea"
              :rows="3"
              placeholder="请输入解决方案"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
          
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="版本" prop="version">
                <el-input
                  v-model="editForm.version"
                  placeholder="请输入版本信息"
                  maxlength="100"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="浏览器" prop="browser">
                <el-input
                  v-model="editForm.browser"
                  placeholder="请输入浏览器信息"
                  maxlength="100"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="操作系统" prop="os">
                <el-input
                  v-model="editForm.os"
                  placeholder="请输入操作系统信息"
                  maxlength="100"
                />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-form-item label="标签" prop="tags">
            <el-select
              v-model="editForm.tags"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="请选择或输入标签"
              style="width: 100%"
            >
              <el-option
                v-for="tag in commonTags"
                :key="tag"
                :label="tag"
                :value="tag"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 附件 -->
      <el-card 
        class="info-card" 
        shadow="never"
        v-if="props.mode === 'view' && defect?.attachments?.length"
      >
        <template #header>
          <div class="card-header">
            <span>附件 ({{ defect.attachments.length }})</span>
          </div>
        </template>
        
        <div class="attachments-grid">
          <div 
            v-for="attachment in defect.attachments" 
            :key="attachment.id"
            class="attachment-item"
          >
            <div class="attachment-icon">
              <el-icon size="24">
                <Document v-if="isDocumentFile(attachment.file_type)" />
                <Picture v-else-if="isImageFile(attachment.file_type)" />
                <Files v-else />
              </el-icon>
            </div>
            <div class="attachment-info">
              <div class="attachment-name">{{ attachment.file_name }}</div>
              <div class="attachment-size">{{ formatFileSize(attachment.file_size) }}</div>
            </div>
            <div class="attachment-actions">
              <el-button 
                type="primary" 
                size="small" 
                :icon="Download"
                @click="downloadAttachment(attachment)"
              >
                下载
              </el-button>
              <el-button 
                type="default" 
                size="small" 
                :icon="View"
                @click="previewAttachment(attachment)"
                v-if="canPreview(attachment.file_type)"
              >
                预览
              </el-button>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 状态流转历史 -->
      <el-card class="info-card" shadow="never" v-if="props.mode === 'view'">
        <template #header>
          <div class="card-header">
            <span>状态流转历史</span>
            <el-button 
              type="text" 
              size="small"
              @click="loadStatusHistory"
              :loading="loadingHistory"
            >
              刷新
            </el-button>
          </div>
        </template>
        
        <el-timeline v-if="statusHistory.length">
          <el-timeline-item
            v-for="history in statusHistory"
            :key="history.id"
            :timestamp="formatDate(history.operated_at)"
            placement="top"
          >
            <div class="history-item">
              <div class="history-header">
                <UserDisplay 
                  :name="history.operator_name || '未知用户'"
                  :avatar="history.operator_avatar"
                  :avatar-size="20"
                  :compact="true"
                />
                <div class="status-change">
                  <el-tag 
                    :type="getStatusTagType(history.from_status)"
                    size="small"
                  >
                    {{ getStatusLabel(history.from_status) }}
                  </el-tag>
                  <el-icon><ArrowRight /></el-icon>
                  <el-tag 
                    :type="getStatusTagType(history.to_status)"
                    size="small"
                  >
                    {{ getStatusLabel(history.to_status) }}
                  </el-tag>
                </div>
              </div>
              <div class="history-comment" v-if="history.comment">
                {{ history.comment }}
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>
        
        <el-empty 
          v-else-if="!loadingHistory"
          description="暂无状态流转记录"
          :image-size="80"
        />
      </el-card>

      <!-- 评论区 -->
      <el-card class="info-card" shadow="never" v-if="props.mode === 'view'">
        <template #header>
          <div class="card-header">
            <span>评论 ({{ comments.length }})</span>
          </div>
        </template>
        
        <!-- 添加评论 -->
        <div class="add-comment">
          <el-input
            v-model="newComment"
            type="textarea"
            :rows="3"
            placeholder="添加评论..."
            maxlength="500"
            show-word-limit
          />
          <div class="comment-actions">
            <el-button 
              type="primary" 
              size="small"
              @click="addComment"
              :loading="addingComment"
              :disabled="!newComment.trim()"
            >
              发表评论
            </el-button>
          </div>
        </div>
        
        <!-- 评论列表 -->
        <div class="comments-list" v-if="comments.length">
          <div 
            v-for="comment in comments" 
            :key="comment.id"
            class="comment-item"
          >
            <div class="comment-header">
              <div class="user-info">
                <UserDisplay 
                  :name="comment.author_name || '未知用户'"
                  :avatar="comment.author_avatar"
                  :avatar-size="32"
                  :avatar-only="false"
                  :compact="true"
                />
                <div class="comment-time">{{ formatDate(comment.created_at) }}</div>
              </div>
              <el-dropdown 
                v-if="canDeleteComment(comment)"
                @command="handleCommentCommand"
              >
                <el-button type="text" size="small" :icon="MoreFilled" />
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item 
                      :command="`delete-${comment.id}`"
                      :icon="Delete"
                    >
                      删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="comment-content">{{ comment.content }}</div>
          </div>
        </div>
        
        <el-empty 
          v-else
          description="暂无评论"
          :image-size="80"
        />
      </el-card>
    </div>

    <!-- 加载状态 -->
    <div v-else class="loading-container">
      <el-skeleton :rows="10" animated />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Edit,
  MoreFilled,
  ArrowDown,
  CopyDocument,
  Delete,
  Document,
  Picture,
  Files,
  Download,
  View,
  ArrowRight
} from '@element-plus/icons-vue';
import type { 
  Defect, 
  DefectStatus,
  DefectStatusHistory,
  DefectComment,
  User
} from '@/types';
import { formatDate } from '@/utils/date';
import { getCurrentUser } from '@/utils/auth';
import { 
  getDefectStatusHistory,
  updateDefect,
  createDefect
} from '@/api/defects';
import {
  getCommentsByTarget,
  addDefectComment,
  deleteComment as deleteCommentApi
} from '@/api/comments';
import { getUsers } from '@/api/users';
import { getProjectsPagination } from '@/api/projects';
import RichTextEditor from '@/components/common/RichTextEditor.vue';
import UserDisplay from '@/components/common/UserDisplay.vue';
import {
  DEFECT_STATUS_OPTIONS,
  DEFECT_PRIORITY_OPTIONS,
  DEFECT_SEVERITY_OPTIONS,
  DEFECT_TYPE_OPTIONS,
  DEFECT_SOURCE_OPTIONS,
  DEFECT_STATUS_MAP,
  DEFECT_PRIORITY,
  DEFECT_SEVERITY_MAP,
  DEFECT_TYPE_MAP,
  DEFECT_SOURCE_MAP,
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

// Props
interface Props {
  visible: boolean;
  defect?: Defect | null;
  mode?: 'view' | 'edit' | 'create'; // 新增模式属性
  projects?: any[];
  users?: User[];
  submitting?: boolean; // 新增提交状态属性
}

const props = withDefaults(defineProps<Props>(), {
  defect: null,
  mode: 'view',
  projects: () => [],
  users: () => [],
  submitting: false
});

// Emits
interface Emits {
  (e: 'update:visible', visible: boolean): void;
  (e: 'edit', defect: Defect): void;
  (e: 'create', defect: any): void; // 新增创建事件
  (e: 'delete', defect: Defect): void;
  (e: 'close'): void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const drawerVisible = ref(false);
const statusHistory = ref<DefectStatusHistory[]>([]);
const comments = ref<DefectComment[]>([]);
const newComment = ref('');
const loadingHistory = ref(false);
const addingComment = ref(false);
const currentUser = ref<User | null>(null);

// 编辑模式相关
const isEditing = ref(false);
const saving = ref(false);
const lastSubmitTime = ref(0);
const editForm = ref<any>({});
const editFormRef = ref();
const descriptionFormRef = ref();
const projects = ref<any[]>([]);
const users = ref<User[]>([]);

// 选项数据 - 使用统一常量
const typeOptions = DEFECT_TYPE_OPTIONS;
const priorityOptions = DEFECT_PRIORITY_OPTIONS;
const severityOptions = DEFECT_SEVERITY_OPTIONS;
const sourceOptions = DEFECT_SOURCE_OPTIONS;

// 常用标签
const commonTags = ref([
  '数据',
  '界面',
  '性能',
  '兼容性',
  '安全',
  '功能',
  '用户体验',
  '移动端',
  '桌面端',
  '紧急修复'
]);

// 表单验证规则
const editRules = {
  title: [
    { required: true, message: '请输入缺陷标题', trigger: 'blur' },
    { min: 1, max: 200, message: '标题长度在 1 到 200 个字符', trigger: 'blur' }
  ],
  project_id: [
    { required: true, message: '请选择项目', trigger: 'change' }
  ],
  type: [
    { required: true, message: '请选择缺陷类型', trigger: 'change' }
  ],
  priority: [
    { required: true, message: '请选择优先级', trigger: 'change' }
  ],
  severity: [
    { required: true, message: '请选择严重程度', trigger: 'change' }
  ],
  source: [
    { required: true, message: '请选择缺陷来源', trigger: 'change' }
  ],
  description: [
    { required: true, message: '请输入缺陷描述', trigger: 'blur' }
  ]
};

// 获取当前用户信息
const loadCurrentUser = async () => {
  try {
    const user = await getCurrentUser();
    if (user) {
      currentUser.value = {
        id: user.id,
        role: user.role,
        name: user.name || user.username,
        avatar: user.avatar,
        username: user.username,
        email: user.email,
        status: user.status,
        is_active: user.is_active || true,
        is_verified: user.is_verified || true,
        created_at: user.created_at,
        updated_at: user.updated_at
      };
    }
  } catch (error) {
    console.error('获取用户信息失败:', error);
  }
};

// 计算属性
const canEdit = computed(() => {
  if (!props.defect || !currentUser.value) return false;
  // 管理员、项目当前责任人、报告人、处理人可以编辑
  return currentUser.value.role === 'super_admin' || currentUser.value.role === 'admin' || 
         props.defect.reporter_id === currentUser.value.id ||
         props.defect.assignee_id === currentUser.value.id;
});

const canDelete = computed(() => {
  if (!props.defect || !currentUser.value) return false;
  // 管理员、报告人可以删除
  return currentUser.value.role === 'super_admin' || currentUser.value.role === 'admin' || 
         props.defect.reporter_id === currentUser.value.id;
});

// 状态映射
// 映射对象已移至统一常量文件，这里保留兼容性别名
const statusMap = DEFECT_STATUS_MAP;
const priorityMap = DEFECT_PRIORITY;
const severityMap = DEFECT_SEVERITY_MAP;
const typeMap = DEFECT_TYPE_MAP;
const sourceMap = DEFECT_SOURCE_MAP;

// 标签类型映射和文本获取函数已移至统一常量文件，这里保留兼容性别名
const getStatusTagType = getDefectStatusTagType;
const getPriorityTagType = getDefectPriorityTagType;
const getSeverityTagType = getDefectSeverityTagType;
const getTypeTagType = getDefectTypeTagType;
const getSourceTagType = getDefectSourceTagType;
const getStatusLabel = getDefectStatusLabel;
const getPriorityLabel = getDefectPriorityLabel;
const getSeverityLabel = getDefectSeverityLabel;
const getTypeLabel = getDefectTypeLabel;
const getSourceLabel = getDefectSourceLabel;

// 工具函数
const isOverdue = (due_date: string | null | undefined) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

const isImageFile = (type: string) => {
  return type.startsWith('image/');
};

const isDocumentFile = (type: string) => {
  return type.includes('pdf') || 
         type.includes('word') || 
         type.includes('excel') ||
         type.includes('text');
};

const canPreview = (type: string) => {
  return isImageFile(type) || type.includes('pdf');
};

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const canDeleteComment = (comment: DefectComment) => {
  if (!currentUser.value) return false;
  return currentUser.value.role === 'super_admin' || currentUser.value.role === 'admin' || 
         comment.author_id === currentUser.value.id;
};

const getStepsToReproduce = (steps: string | string[] | null | undefined) => {
  if (!steps) return [];
  if (typeof steps === 'string') {
    return steps.split('\n').filter(step => step.trim());
  }
  return Array.isArray(steps) ? steps.filter(step => step.trim()) : [];
};

// 事件处理
// 获取抽屉标题
const getDrawerTitle = () => {
  switch (props.mode) {
    case 'create':
      return '新增缺陷';
    case 'edit':
      return '编辑缺陷';
    case 'view':
    default:
      return '缺陷详情';
  }
};

// 编辑模式相关方法
const enterEditMode = () => {
  if (!props.defect) return;
  
  // 触发edit事件，通知父组件切换到编辑模式
  emit('edit', props.defect);
  
  isEditing.value = true;
  editForm.value = {
    title: props.defect.title,
    project_id: props.defect.project_id,
    type: props.defect.type,
    priority: props.defect.priority,
    severity: props.defect.severity,
    source: props.defect.source,
    assignee_id: props.defect.assignee_id,
    handler_id: props.defect.handler_id,
    verifier_id: props.defect.verifier_id,
    due_date: props.defect.due_date,
    description: props.defect.description,
    steps_to_reproduce: typeof props.defect.steps_to_reproduce === 'string' 
      ? props.defect.steps_to_reproduce.split('\n').filter(step => step.trim())
      : [...(props.defect.steps_to_reproduce || [''])],
    expected_result: props.defect.expected_result,
    actual_result: props.defect.actual_result,
    environment: props.defect.environment,
    resolution: props.defect.resolution,
    version: props.defect.version || '',
    browser: props.defect.browser || '',
    os: props.defect.os || '',
    tags: props.defect.tags || []
  };
  
  loadProjects();
  loadUsers();
};

const cancelEdit = () => {
  if (props.mode === 'create' || props.mode === 'edit') {
    // 在新建和编辑模式下，取消操作应该关闭整个抽屉页面
    handleClose();
  } else {
    // 在查看模式下的编辑状态，只退出编辑模式
    isEditing.value = false;
    editForm.value = {};
  }
};

const saveChanges = async () => {
  const now = Date.now();
  
  // 防止重复提交：检查状态和时间间隔
  if (saving.value || props.submitting || (now - lastSubmitTime.value < 2000)) {
    console.log('防止重复提交:', { saving: saving.value, submitting: props.submitting, timeDiff: now - lastSubmitTime.value });
    return;
  }
  
  lastSubmitTime.value = now;
  
  try {
    await editFormRef.value?.validate();
    
    saving.value = true;
    
    const formData = {
      ...editForm.value,
      steps_to_reproduce: editForm.value.steps_to_reproduce
        .filter((step: string) => step.trim())
        .join('\n'),
      // 处理due_date字段：如果为空字符串，则设置为null
      due_date: editForm.value.due_date || null
    };
    
    if (props.mode === 'create') {
      // 创建新缺陷
      const response = await createDefect(formData);
      ElMessage.success('缺陷创建成功');
      emit('create', response.data);
    } else if (props.mode === 'edit' && props.defect) {
      // 更新现有缺陷
      await updateDefect(props.defect.id, formData);
      ElMessage.success('缺陷更新成功');
      emit('edit', { ...props.defect, ...formData });
    }
    
    isEditing.value = false;
  } catch (error) {
    console.error('保存缺陷失败:', error);
    ElMessage.error(props.mode === 'create' ? '创建缺陷失败' : '更新缺陷失败');
  } finally {
    saving.value = false;
  }
};

const addStep = () => {
  editForm.value.steps_to_reproduce.push('');
};

const removeStep = (index: number) => {
  editForm.value.steps_to_reproduce.splice(index, 1);
};

const loadProjects = async () => {
  try {
    const response = await getProjectsPagination({ page: 1, limit: 100 });
    projects.value = response.records || [];
  } catch (error) {
    console.error('加载项目列表失败:', error);
  }
};

const loadUsers = async () => {
  try {
    const response = await getUsers();
    users.value = response.data || [];
  } catch (error) {
    console.error('加载用户列表失败:', error);
  }
};

const handleEdit = () => {
  enterEditMode();
};

const handleCommand = (command: string) => {
  if (!props.defect) return;
  
  switch (command) {
    case 'copy':
      copyDefectLink();
      break;
    case 'delete':
      handleDelete();
      break;
  }
};

const copyDefectLink = () => {
  const url = `${window.location.origin}/defects/${props.defect?.id}`;
  navigator.clipboard.writeText(url).then(() => {
    ElMessage.success('链接已复制到剪贴板');
  }).catch(() => {
    ElMessage.error('复制失败');
  });
};

const handleDelete = async () => {
  if (!props.defect) return;
  
  try {
    await ElMessageBox.confirm(
      '确定要删除这个缺陷吗？删除后无法恢复。',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    emit('delete', props.defect);
  } catch {
    // 用户取消
  }
};

const downloadAttachment = (attachment: any) => {
  try {
    const link = document.createElement('a');
    link.href = attachment.file_url || attachment.url;
    link.download = attachment.file_name || attachment.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    ElMessage.success('开始下载文件');
  } catch (error) {
    console.error('下载文件失败:', error);
    ElMessage.error('下载文件失败');
  }
};

const previewAttachment = (attachment: any) => {
  try {
    const url = attachment.file_url || attachment.url;
    window.open(url, '_blank');
  } catch (error) {
    console.error('预览文件失败:', error);
    ElMessage.error('预览文件失败');
  }
};

const loadStatusHistory = async () => {
  if (!props.defect) return;
  
  loadingHistory.value = true;
  try {
    const response = await getDefectStatusHistory(props.defect.id);
    const rawData = response.data || [];
    
    // 转换后端数据格式到前端期望的格式
    statusHistory.value = rawData.map((item: any, index: number) => {
      // 从comment中提取from_status和to_status
      let from_status: DefectStatus = 'new';
      let to_status: DefectStatus = (item.status as DefectStatus) || 'new';
      
      if (item.comment && typeof item.comment === 'string') {
        const match = item.comment.match(/状态从\s*(\w+)\s*变更为\s*(\w+)/);
        if (match) {
          // 确保状态值符合DefectStatus枚举
          const validStatuses: DefectStatus[] = ['new', 'assigned', 'in_progress', 'resolved', 'verified', 'closed', 'reopened'];
          from_status = validStatuses.includes(match[1] as DefectStatus) ? match[1] as DefectStatus : 'new';
          to_status = validStatuses.includes(match[2] as DefectStatus) ? match[2] as DefectStatus : 'new';
        }
      }
      
      return {
        id: `history_${index}`, // 生成临时ID
        defect_id: props.defect?.id || '',
        from_status,
        to_status,
        reason: item.comment || '',
        operator_id: item.changed_by || '',
        operator_name: item.changed_by_name || '未知用户',
        operator_avatar: undefined,
        operated_at: item.changed_at || '',
        comment: item.comment || ''
      };
    });
  } catch (error) {
    console.error('加载状态历史失败:', error);
    statusHistory.value = [];
    ElMessage.error('加载状态历史失败');
  } finally {
    loadingHistory.value = false;
  }
};

const loadComments = async () => {
  if (!props.defect) return;
  
  try {
    const response = await getCommentsByTarget('defect', props.defect.id);
    // 处理后端返回的数据结构：{data: {comments: [...], total: 2}} 或 {data: {records: [...]}}
    const commentRecords = response.data?.comments || response.data?.records || [];
    comments.value = commentRecords.map(comment => ({
      ...comment,
      defect_id: props.defect!.id,
      is_internal: comment.is_internal ?? false,
      // 处理author字段映射，提供默认值
      author_name: comment.author?.name || comment.author_name || '未知用户',
      author_avatar: comment.author?.avatar || comment.author_avatar
    }));
  } catch (error) {
    console.error('加载评论失败:', error);
    comments.value = [];
    ElMessage.error('加载评论失败');
  }
};

const addComment = async () => {
  if (!newComment.value.trim() || !props.defect) return;
  
  addingComment.value = true;
  try {
    const response = await addDefectComment(props.defect.id, newComment.value);
    
    // 将Comment类型转换为DefectComment类型，处理author字段映射
    const defectComment: DefectComment = {
      ...response.data,
      defect_id: props.defect!.id,
      is_internal: response.data.is_internal ?? false,
      author_name: response.data.author?.name || response.data.author_name || '未知用户',
      author_avatar: response.data.author?.avatar || response.data.author_avatar
    };
    comments.value.unshift(defectComment);
    newComment.value = '';
    ElMessage.success('评论添加成功');
  } catch (error) {
    console.error('添加评论失败:', error);
    ElMessage.error('添加评论失败');
  } finally {
    addingComment.value = false;
  }
};

const handleCommentCommand = async (command: string) => {
  if (command.startsWith('delete-')) {
    const commentId = command.replace('delete-', '');
    
    try {
      await ElMessageBox.confirm(
        '确定要删除这条评论吗？',
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      );
      
      if (props.defect) {
        await deleteCommentApi(commentId);
        comments.value = comments.value.filter(c => c.id !== commentId);
        ElMessage.success('评论删除成功');
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除评论失败:', error);
        ElMessage.error('删除评论失败');
      }
    }
  }
};

const handleClose = () => {
  emit('update:visible', false);
  emit('close');
};

// 组件挂载时获取用户信息
onMounted(() => {
  loadCurrentUser();
});

// 监听 visible 变化
watch(() => props.visible, (newVal) => {
  drawerVisible.value = newVal;
  if (newVal) {
    if (props.mode === 'view' && props.defect) {
      loadStatusHistory();
      loadComments();
    } else if (props.mode === 'create') {
      // 初始化创建表单
      editForm.value = {
        title: '',
        project_id: '',
        type: 'bug',
        priority: 'medium',
        severity: 'minor',
        source: 'manual',
        assignee_id: '',
        handler_id: '',
        verifier_id: '',
        due_date: null,
        description: '',
        steps_to_reproduce: [''],
        expected_result: '',
        actual_result: '',
        environment: '',
        resolution: '',
        version: '',
        browser: '',
        os: '',
        tags: []
      };
      loadProjects();
      loadUsers();
    } else if (props.mode === 'edit' && props.defect) {
      // 初始化编辑表单
      editForm.value = {
        title: props.defect.title,
        project_id: props.defect.project_id,
        type: props.defect.type,
        priority: props.defect.priority,
        severity: props.defect.severity,
        source: props.defect.source,
        assignee_id: props.defect.assignee_id,
        handler_id: props.defect.handler_id,
        verifier_id: props.defect.verifier_id,
        due_date: props.defect.due_date,
        description: props.defect.description,
        steps_to_reproduce: typeof props.defect.steps_to_reproduce === 'string' 
          ? props.defect.steps_to_reproduce.split('\n').filter(step => step.trim())
          : [...(props.defect.steps_to_reproduce || [''])],
        expected_result: props.defect.expected_result,
        actual_result: props.defect.actual_result,
        environment: props.defect.environment,
        resolution: props.defect.resolution,
        version: props.defect.version || '',
        browser: props.defect.browser || '',
        os: props.defect.os || '',
        tags: props.defect.tags || []
      };
      loadProjects();
      loadUsers();
    }
  }
});

// 监听 drawerVisible 变化
watch(drawerVisible, (newVal) => {
  if (!newVal) {
    emit('update:visible', false);
  }
});
</script>

<style scoped>
@import '@/styles/defects/defect-detail.less';

/* 让drawer覆盖整个页面，包括顶部时间天气和登录信息 */
:deep(.el-drawer) {
  z-index: 99999 !important;
  position: fixed !important;
}

:deep(.el-overlay) {
  z-index: 99998 !important;
  position: fixed !important;
}

/* 确保drawer容器也有足够高的z-index */
:deep(.el-drawer__container) {
  z-index: 99999 !important;
}

/* 覆盖可能的Element Plus默认样式 */
.el-drawer,
.el-overlay {
  z-index: 99999 !important;
}

.defect-detail {
  padding: 20px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
}

.header-left {
  display: flex;
  gap: 8px;
  align-items: center;
}

.header-right {
  display: flex;
  gap: 10px;
  align-items: center;
}

.status-tag,
.priority-tag,
.severity-tag {
  margin-right: 8px;
}

.info-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  margin-right: 4px;
}

.description-content {
  padding: 20px 0;
}

.description-section {
  margin-bottom: 24px;
}

.description-section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
}

.content-text {
  color: #303133;
  line-height: 1.6;
  white-space: pre-wrap;
}

.steps-list {
  list-style: decimal;
  padding-left: 20px;
  margin: 0;
}

.steps-list li {
  padding: 8px 0;
  color: #303133;
  line-height: 1.6;
}

.attachments-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.attachment-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.attachment-icon {
  color: #909399;
}

.attachment-info {
  flex: 1;
  min-width: 0;
}

.attachment-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
  word-break: break-all;
}

.attachment-size {
  font-size: 12px;
  color: #909399;
}

.attachment-actions {
  display: flex;
  gap: 8px;
}

.history-item {
  background: #f8f9fa;
  padding: 12px;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.operator-name {
  font-weight: 500;
  color: #303133;
}

.status-change {
  display: flex;
  align-items: center;
  gap: 8px;
}

.history-comment {
  color: #606266;
  font-size: 14px;
  line-height: 1.5;
}

.add-comment {
  margin-bottom: 20px;
}

.comment-actions {
  margin-top: 12px;
  text-align: right;
}

.comments-list {
  max-height: 400px;
  overflow-y: auto;
}

.comment-item {
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 12px;
  background: #fafafa;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.comment-time {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.comment-content {
  color: #606266;
  line-height: 1.6;
  white-space: pre-wrap;
}

.loading-container {
  padding: 40px;
}

/* 编辑模式样式 */
.edit-form {
  padding: 20px 0;
}

.description-form {
  padding: 20px 0;
}

.steps-editor {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background: #fafafa;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.step-item:last-child {
  margin-bottom: 12px;
}

.step-input {
  flex: 1;
}

/* 详情页面用户显示组件样式优化 */
:deep(.el-descriptions-item .user-display.compact) {
  gap: 1px !important;
}

:deep(.el-descriptions-item .user-display) {
  gap: 1px !important;
}
</style>