<template>
  <div class="document-detail-page">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="8" animated />
    </div>

    <!-- 文档详情 -->
    <div v-else-if="documentData" class="document-content">
      <!-- 头部信息 -->
      <div class="document-header">
        <div class="header-left">
          <el-button @click="goBack" type="text" class="back-btn">
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
          <div class="document-info">
            <div class="document-title">
              <el-icon class="file-icon">
                <component :is="getFileIcon(documentData.name)" />
              </el-icon>
              <h1>{{ documentData.name }}</h1>
            </div>
            <div class="document-meta">
              <span class="meta-item">
                <el-icon><User /></el-icon>
                {{ documentData.createdBy?.name || '未知' }}
              </span>
              <span class="meta-item">
                <el-icon><Clock /></el-icon>
                {{ formatDate(documentData.created_at || '') }}
              </span>
              <span v-if="documentData.size" class="meta-item">
                <el-icon><Document /></el-icon>
                {{ formatFileSize(documentData.size || 0) }}
              </span>
            </div>
          </div>
        </div>
        <div class="header-right">
          <el-button-group>
            <el-button @click="downloadDocument" type="primary">
              <el-icon><Download /></el-icon>
              下载
            </el-button>
            <el-button @click="showRenameDialog = true">
              <el-icon><Edit /></el-icon>
              重命名
            </el-button>
            <el-button @click="showMoveDialog = true">
              <el-icon><FolderOpened /></el-icon>
              移动
            </el-button>
            <el-button @click="confirmDelete" type="danger">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </el-button-group>
        </div>
      </div>

      <!-- 文档预览区域 -->
      <div class="document-preview">
        <!-- 图片预览 -->
        <div v-if="isImage(documentData.name)" class="image-preview">
          <el-image
            :src="documentData.previewUrl || documentData.downloadUrl"
            :alt="documentData.name"
            fit="contain"
            class="preview-image"
            :preview-src-list="[documentData.previewUrl || documentData.downloadUrl]"
          />
        </div>

        <!-- PDF预览 -->
        <div v-else-if="isPdf(documentData.name)" class="pdf-preview">
          <iframe
            :src="documentData.previewUrl || documentData.downloadUrl"
            class="pdf-iframe"
            frameborder="0"
          ></iframe>
        </div>

        <!-- 文本文件预览 -->
        <div v-else-if="isText(documentData.name)" class="text-preview">
          <el-card class="text-content">
            <pre v-if="textContent">{{ textContent }}</pre>
            <div v-else class="loading-text">
              <el-icon class="is-loading"><Loading /></el-icon>
              正在加载文本内容...
            </div>
          </el-card>
        </div>

        <!-- 视频预览 -->
        <div v-else-if="isVideo(documentData.name)" class="video-preview">
          <video
            :src="documentData.downloadUrl"
            controls
            class="preview-video"
            preload="metadata"
          >
            您的浏览器不支持视频播放。
          </video>
        </div>

        <!-- 音频预览 -->
        <div v-else-if="isAudio(documentData.name)" class="audio-preview">
          <div class="audio-container">
            <div class="audio-info">
              <el-icon class="audio-icon"><Headset /></el-icon>
              <span class="audio-name">{{ documentData.name }}</span>
            </div>
            <audio
              :src="documentData.downloadUrl"
              controls
              class="preview-audio"
              preload="metadata"
            >
              您的浏览器不支持音频播放。
            </audio>
          </div>
        </div>

        <!-- 不支持预览的文件 -->
        <div v-else class="no-preview">
          <div class="no-preview-content">
            <el-icon class="no-preview-icon">
              <component :is="getFileIcon(documentData.name)" />
            </el-icon>
            <h3>无法预览此文件</h3>
            <p>{{ getFileTypeName(getFileExtension(documentData.name)) }}文件不支持在线预览</p>
            <el-button @click="downloadDocument" type="primary" size="large">
              <el-icon><Download /></el-icon>
              下载文件
            </el-button>
          </div>
        </div>
      </div>

      <!-- 文档属性 -->
      <div class="document-properties">
        <el-card>
          <template #header>
            <span>文档属性</span>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="文件名">{{ documentData.name }}</el-descriptions-item>
            <el-descriptions-item label="文件类型">{{ getFileTypeName(getFileExtension(documentData.name)) }}</el-descriptions-item>
            <el-descriptions-item label="文件大小" v-if="documentData.size">{{ formatFileSize(documentData.size || 0) }}</el-descriptions-item>
            <el-descriptions-item label="创建者">{{ documentData.createdBy?.name || '未知' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatDate(documentData.created_at || '') }}</el-descriptions-item>
            <el-descriptions-item label="修改时间">{{ formatDate(documentData.updated_at || '') }}</el-descriptions-item>
            <el-descriptions-item label="文件路径">{{ documentData.path || '/' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else class="error-container">
      <el-result
        icon="error"
        title="加载失败"
        sub-title="无法加载文档详情，请稍后重试"
      >
        <template #extra>
          <el-button @click="loadDocument" type="primary">重新加载</el-button>
          <el-button @click="goBack">返回</el-button>
        </template>
      </el-result>
    </div>

    <!-- 重命名对话框 -->
    <el-dialog
      v-model="showRenameDialog"
      title="重命名文档"
      width="400px"
      :before-close="handleRenameClose"
    >
      <el-form :model="renameForm" :rules="renameRules" ref="renameFormRef">
        <el-form-item label="新名称" prop="name">
          <el-input
            v-model="renameForm.name"
            placeholder="请输入新的文件名"
            @keyup.enter="handleRename"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showRenameDialog = false">取消</el-button>
        <el-button @click="handleRename" type="primary" :loading="renaming">确定</el-button>
      </template>
    </el-dialog>

    <!-- 移动对话框 -->
    <el-dialog
      v-model="showMoveDialog"
      title="移动文档"
      width="500px"
      :before-close="handleMoveClose"
    >
      <div class="move-dialog-content">
        <p>选择目标文件夹：</p>
        <el-tree
          ref="folderTreeRef"
          :data="folderTree"
          :props="treeProps"
          node-key="id"
          :default-expand-all="true"
          :highlight-current="true"
          @node-click="handleFolderSelect"
        >
          <template #default="{ node, data }">
            <span class="folder-node">
              <el-icon><Folder /></el-icon>
              {{ node.label }}
            </span>
          </template>
        </el-tree>
      </div>
      <template #footer>
        <el-button @click="showMoveDialog = false">取消</el-button>
        <el-button @click="handleMove" type="primary" :loading="moving">移动</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import {
  ArrowLeft,
  User,
  Clock,
  Document,
  Download,
  Edit,
  FolderOpened,
  Delete,
  Loading,
  Headset,
  Folder
} from '@element-plus/icons-vue';
import { documentsApi, documentUtils, type Document as DocumentType } from '@/api/documents';
import { documentDetailErrorHandler } from '@/utils/errorHandler';
import { formatDate } from '@/utils/date';

// 路由
const route = useRoute();
const router = useRouter();

// 响应式数据
const loading = ref(true);
const documentData = ref<DocumentType | null>(null);
const textContent = ref('');
const showRenameDialog = ref(false);
const showMoveDialog = ref(false);
const renaming = ref(false);
const moving = ref(false);
const selectedFolderId = ref<string | null>(null);
const folderTree = ref<any[]>([]);

// 表单引用
const renameFormRef = ref<FormInstance>();

// 重命名表单
const renameForm = reactive({
  name: ''
});

// 表单验证规则
const renameRules: FormRules = {
  name: [
    { required: true, message: '请输入文件名', trigger: 'blur' },
    { min: 1, max: 255, message: '文件名长度在 1 到 255 个字符', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        const result = documentUtils.validateFileName(value);
        if (!result.valid) {
          callback(new Error(result.message));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ]
};

// 树形组件属性
const treeProps = {
  children: 'children',
  label: 'name'
};

// 计算属性
const documentId = computed(() => route.params.id as string);

// 方法
const loadDocument = async () => {
  try {
    loading.value = true;
    const response = await documentsApi.getDocument(documentId.value);
    documentData.value = response;
    
    // 如果是文本文件，加载文本内容
    if (documentData.value && isText(documentData.value.name)) {
      await loadTextContent();
    }
  } catch (error) {
    console.error('加载文档失败:', error);
    ElMessage.error(documentDetailErrorHandler.load.getErrorMessage(error));
  } finally {
    loading.value = false;
  }
};

const loadTextContent = async () => {
  try {
    if (!documentData.value) return;
    
    const response = await fetch(documentData.value.downloadUrl || '');
    const text = await response.text();
    textContent.value = text;
  } catch (error) {
    console.error('加载文本内容失败:', error);
    textContent.value = '无法加载文本内容';
  }
};

const loadFolderTree = async () => {
  try {
    const response = await documentsApi.getDocuments({ limit: 1000 });
    const folders = response.records.filter(doc => doc.type === 'folder');
    folderTree.value = buildFolderTree(folders);
  } catch (error) {
    console.error('加载文件夹树失败:', error);
  }
};

const buildFolderTree = (folders: DocumentType[]): any[] => {
  const tree: any[] = [];
  const map = new Map();
  
  // 添加根目录
  tree.push({
    id: null,
    name: '根目录',
    children: []
  });
  map.set(null, tree[0]);
  
  // 构建文件夹映射
  folders.forEach(folder => {
    map.set(folder.id, {
      id: folder.id,
      name: folder.name,
      children: []
    });
  });
  
  // 构建树形结构
  folders.forEach(folder => {
    const parent = map.get(folder.parentId || null);
    const current = map.get(folder.id);
    if (parent && current) {
      parent.children.push(current);
    }
  });
  
  return tree;
};

const goBack = () => {
  router.back();
};

const downloadDocument = async () => {
  try {
    if (!documentData.value) return;
    
    const blob = await documentsApi.downloadDocument(documentData.value.id);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = documentData.value.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    ElMessage.success('下载成功');
  } catch (error) {
    console.error('下载失败:', error);
    ElMessage.error(documentDetailErrorHandler.download.getErrorMessage(error));
  }
};

const handleRename = async () => {
  if (!renameFormRef.value || !documentData.value) return;
  
  try {
    await renameFormRef.value.validate();
    renaming.value = true;
    
    await documentsApi.renameDocument({
      id: documentData.value.id,
      name: renameForm.name
    });
    
    documentData.value.name = renameForm.name;
    showRenameDialog.value = false;
    ElMessage.success('重命名成功');
  } catch (error) {
    console.error('重命名失败:', error);
    ElMessage.error(documentDetailErrorHandler.rename.getErrorMessage(error));
  } finally {
    renaming.value = false;
  }
};

const handleRenameClose = () => {
  renameForm.name = documentData.value?.name || '';
  showRenameDialog.value = false;
};

const handleFolderSelect = (data: any) => {
  selectedFolderId.value = data.id;
};

const handleMove = async () => {
  if (!documentData.value) return;
  
  try {
    moving.value = true;
    
    await documentsApi.moveDocument({
      id: documentData.value.id,
      targetParentId: selectedFolderId.value || undefined
    });
    
    showMoveDialog.value = false;
    ElMessage.success('移动成功');
    
    // 重新加载文档信息
    await loadDocument();
  } catch (error) {
    console.error('移动失败:', error);
    ElMessage.error(documentDetailErrorHandler.move.getErrorMessage(error));
  } finally {
    moving.value = false;
  }
};

const handleMoveClose = () => {
  selectedFolderId.value = null;
  showMoveDialog.value = false;
};

const confirmDelete = async () => {
  if (!documentData.value) return;
  
  try {
    await ElMessageBox.confirm(
      `确定要删除文档 "${documentData.value.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    await documentsApi.deleteDocument(documentData.value.id);
    ElMessage.success('删除成功');
    router.push('/documents');
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error);
      ElMessage.error(documentDetailErrorHandler.delete.getErrorMessage(error));
    }
  }
};

// 文件类型判断
const isImage = (filename: string) => documentUtils.isImage(filename);
const isVideo = (filename: string) => documentUtils.isVideo(filename);
const isAudio = (filename: string) => documentUtils.isAudio(filename);
const isPdf = (filename: string) => documentUtils.getFileExtension(filename) === 'pdf';
const isText = (filename: string) => {
  const extension = documentUtils.getFileExtension(filename);
  return ['txt', 'md', 'json', 'xml', 'csv', 'log'].includes(extension);
};

// 工具函数
const getFileExtension = documentUtils.getFileExtension;
const formatFileSize = documentUtils.formatFileSize;
const getFileIcon = (filename: string) => {
  const extension = documentUtils.getFileExtension(filename);
  // 这里返回对应的图标组件名
  return 'Document'; // 简化处理，实际应该根据文件类型返回不同图标
};

const getFileTypeName = (extension: string) => {
  const nameMap: Record<string, string> = {
    'pdf': 'PDF文档',
    'doc': 'Word文档',
    'docx': 'Word文档',
    'xls': 'Excel表格',
    'xlsx': 'Excel表格',
    'ppt': 'PowerPoint演示文稿',
    'pptx': 'PowerPoint演示文稿',
    'txt': '文本文件',
    'jpg': '图片文件',
    'jpeg': '图片文件',
    'png': '图片文件',
    'gif': '图片文件',
    'mp4': '视频文件',
    'mp3': '音频文件'
  };
  return nameMap[extension] || '未知文件';
};

// 生命周期
onMounted(async () => {
  await loadDocument();
  await loadFolderTree();
  
  // 初始化重命名表单
  if (documentData.value) {
    renameForm.name = documentData.value.name;
  }
});
</script>

<style scoped lang="less">
@import '@/styles/documents/document-detail.less';
</style>