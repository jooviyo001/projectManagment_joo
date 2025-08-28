<template>
  <div class="office-editor">
    <!-- OnlyOffice 编辑模式（需配置 VITE_ONLYOFFICE_URL） -->
    <div v-if="useOnlyOffice" class="onlyoffice-wrap">
      <div ref="containerRef" class="onlyoffice-container"></div>
      <div v-if="error" class="error">OnlyOffice 加载失败：{{ error }}</div>
    </div>

    <!-- Office Web Viewer 只读预览 -->
    <iframe
      v-else-if="viewerUrl"
      class="office-viewer"
      :src="viewerUrl"
      frameborder="0"
      allowfullscreen
    ></iframe>

    <!-- 后备提示 -->
    <div v-else class="state">
      无法加载在线预览，请下载到本地查看或配置 OnlyOffice Document Server 后重试。
      <div class="actions">
        <button class="btn" @click="$emit('download')">下载</button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';

const props = defineProps<{
  srcAbs: string;                  // 可被外部访问的绝对下载地址（建议 inline=1）
  name: string;                    // 文件名
  type: 'word' | 'excel';          // 办公类型
  mode: 'preview' | 'edit';        // 预览/编辑
}>();

defineEmits<{
  (e: 'download'): void;
}>();

// 运行期配置
const ONLYOFFICE_BASE = (import.meta as any)?.env?.VITE_ONLYOFFICE_URL as string | undefined;
// 仅当提供 OnlyOffice 服务器时启用编辑能力
const useOnlyOffice = computed(() => !!ONLYOFFICE_BASE);

// Office Web Viewer（只读）的URL
const viewerUrl = computed(() => {
  try {
    // 仅只读预览：Microsoft Office Web Viewer
    // 注意：要求 srcAbs 必须公网可达，且对外可直接访问
    const base = 'https://view.officeapps.live.com/op/view.aspx?src=';
    return base + encodeURIComponent(props.srcAbs);
  } catch {
    return '';
  }
});

// OnlyOffice 容器和实例
const containerRef = ref<HTMLDivElement | null>(null);
let editor: any = null;
const error = ref('');

// 推断文件类型
function getFileExt(): string {
  const n = (props.name || '').toLowerCase();
  const ext = n.split('.').pop() || '';
  return ext;
}

function getOnlyOfficeType(): string {
  const ext = getFileExt();
  if (['doc', 'docx', 'rtf', 'odt'].includes(ext)) return 'word';
  if (['xls', 'xlsx', 'ods', 'csv', 'tsv'].includes(ext)) return 'cell';
  return 'word';
}

// 加载 OnlyOffice 脚本
function loadOnlyOfficeScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // 已存在则直接通过
    if (typeof (window as any).DocsAPI !== 'undefined') {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('加载 OnlyOffice 前端脚本失败'));
    document.head.appendChild(s);
  });
}

// 创建/销毁编辑器
async function mountEditor() {
  error.value = '';
  destroyEditor();
  if (!useOnlyOffice.value || !containerRef.value) return;
  try {
    const apiJs = `${ONLYOFFICE_BASE!.replace(/\/+$/, '')}/web-apps/apps/api/documents/api.js`;
    await loadOnlyOfficeScript(apiJs);

    const ext = getFileExt();
    const docType = getOnlyOfficeType();

    // 生成一个临时 key；生产环境应由后端返回稳定Key并签名（JWT）
    const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    // 只演示端到端前端配置，保存回调与鉴权需后端对接
    const config: any = {
      documentType: docType,
      height: '100%',
      width: '100%',
      document: {
        fileType: ext || (props.type === 'excel' ? 'xlsx' : 'docx'),
        title: props.name,
        url: props.srcAbs,          // 需要可直接访问的下载地址
        key
      },
      editorConfig: {
        mode: props.mode === 'edit' ? 'edit' : 'view',
        lang: 'zh-CN',
        customization: {
          autosave: false
        }
      },
      events: {
        onLoad: () => {},
        onError: (e: any) => {
          error.value = (e && (e.message || e.data)) ? String(e.message || e.data) : '未知错误';
        }
      }
    };

    editor = new (window as any).DocsAPI.DocEditor(containerRef.value!, config);
  } catch (e: any) {
    error.value = e?.message || 'OnlyOffice 初始化失败';
  }
}

function destroyEditor() {
  try {
    if (editor && typeof editor.destroyEditor === 'function') {
      editor.destroyEditor();
    }
  } catch {}
  editor = null;
}

onMounted(() => {
  if (useOnlyOffice.value) {
    mountEditor();
  }
});

onBeforeUnmount(() => {
  destroyEditor();
});

// 监听模式变更（预览/编辑切换）
watch(() => props.mode, () => {
  if (useOnlyOffice.value) {
    mountEditor();
  }
});
</script>

<style scoped>
.office-editor { display: contents; }
.onlyoffice-wrap { width: 100%; height: 100%; display: flex; }
.onlyoffice-container { flex: 1 1 auto; min-height: 300px; }
.office-viewer { width: 100%; height: 100%; border: none; }
.state { padding: 24px; color: #374151; }
.actions { margin-top: 8px; display: flex; gap: 8px; }
.btn { padding: 6px 10px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; color: #111827; cursor: pointer; }
</style>