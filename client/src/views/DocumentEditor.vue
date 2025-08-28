<template>
  <div class="doc-editor-page">
    <div class="doc-editor__header">
      <div class="left">
        <button class="btn" type="button" @click="goBack">← 返回</button>
        <span class="title" :title="fileName">{{ fileName }}</span>
        <span class="tag" v-if="mode === 'edit'">编辑模式</span>
        <span class="tag" v-else>预览模式</span>
      </div>
      <div class="right">
        <template v-if="canEdit">
          <button class="btn" :disabled="loading" @click="toggleMode">{{ mode === 'edit' ? '退出编辑' : '进入编辑' }}</button>
          <button class="btn btn-primary" :disabled="loading || !canSave" @click="saveAsNewVersion">保存为新版本</button>
        </template>
        <button class="btn" :disabled="loading || !canDownload" @click="downloadCurrent">下载</button>
      </div>
    </div>

    <div class="doc-editor__body">
      <div v-if="loading" class="state">正在加载预览...</div>
      <div v-else-if="error" class="state error">加载失败：{{ error }}</div>

      <template v-else>
        <!-- 可编辑类型：文本、CSV/TSV -->
        <TextCsvEditor
          v-if="kind === 'text' || kind === 'csv'"
          :mode="mode"
          :kind="kind as any"
          v-model:text="textContent"
          v-model:rows="csvRows"
        />

        <!-- Office 在线编辑/可预览 -->
        <OfficeEditor
          v-else-if="kind === 'word' || kind === 'excel'"
          :src-abs="absSrc"
          :name="fileName"
          :type="(kind === 'word' ? 'word' : 'excel') as any"
          :mode="mode"
          @download="downloadCurrent"
        />

        <!-- 预览类型：图片、PDF、其他 -->
        <PreviewFrame
          v-else
          :kind="previewKind"
          :src="objectUrl"
          :can-download="canDownload"
          @download="downloadCurrent"
        />
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import documentsApi from '@/api/documents';
import { http } from '@/utils/http';
import TextCsvEditor from '@/components/documents/TextCsvEditor.vue';
import PreviewFrame from '@/components/documents/PreviewFrame.vue';
import OfficeEditor from '@/components/documents/OfficeEditor.vue';

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;

// 基本状态
const fileName = ref<string>((route.query.name as string) || '未命名文件');
const loading = ref<boolean>(true);
const error = ref<string>('');

// 展示/编辑类型
type Kind = 'image' | 'pdf' | 'text' | 'csv' | 'word' | 'excel' | 'other';
const kind = ref<Kind>('other');
const mode = ref<'preview' | 'edit'>('preview');

// 资源与内容
const objectUrl = ref<string>('');       // 预览URL（图片/PDF/二进制）
const textContent = ref<string>('');     // 文本编辑内容
const csvRows = ref<string[][]>([]);     // CSV/TSV 编辑内容
const csvDelim = ref<string>(',');       // 分隔符：',' 或 '\t'

// 安全释放 URL
function revoke() {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value);
    objectUrl.value = '';
  }
}

// 兼容 baseURL 为绝对或相对（如 /api、/api/v1）
function computeAbsUrl(raw: string): string {
  const base = (http.instance?.defaults?.baseURL as string) || '';
  const defaultOrigin = window.location.origin;
  let origin = defaultOrigin;
  let apiPrefix = '';

  try {
    if (base && /^https?:\/\//i.test(base)) {
      const bu = new URL(base);
      origin = bu.origin;
      apiPrefix = bu.pathname.replace(/\/+$/, '');
    } else if (base && base.startsWith('/')) {
      origin = defaultOrigin;
      apiPrefix = base.replace(/\/+$/, '');
    }
  } catch {
    origin = defaultOrigin;
    apiPrefix = '';
  }

  if (raw.startsWith('/')) {
    if (apiPrefix && raw.startsWith('/api/')) {
      return origin + apiPrefix + raw.replace(/^\/api/, '');
    }
    return origin + raw;
  }
  return new URL(raw, origin + (apiPrefix ? apiPrefix + '/' : '/')).toString();
}

// 基于文件名后缀与 MIME 判断类型
function inferKind(name: string, mime: string): Kind {
  const n = (name || '').toLowerCase();
  const ext = n.split('.').pop() || '';
  if (/^image\//i.test(mime) || /(png|jpe?g|gif|bmp|webp|svg)$/.test(ext)) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (/(^text\/)|(txt|md|json|xml|log|ini|csv|tsv|js|ts|css|html)$/.test(mime) || /(txt|md|json|xml|log|ini|js|ts|css|html|csv|tsv)$/.test(ext)) {
    // csv/tsv 单独分支
    if (ext === 'csv' || /csv/.test(mime)) return 'csv';
    if (ext === 'tsv' || /tab\-separated|tsv/.test(mime)) { csvDelim.value = '\t'; return 'csv'; }
    return 'text';
  }
  if (/(doc|docx)$/.test(ext) || /word/i.test(mime)) return 'word';
  if (/(xls|xlsx)$/.test(ext) || /excel|spreadsheet/i.test(mime)) return 'excel';
  return 'other';
}

// 解析 CSV/TSV（简化：不处理引号转义）
function parseCsv(text: string, delim: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  return lines.map(line => line.length ? line.split(delim) : ['']);
}

// 序列化 CSV/TSV（简化：不加引号）
function stringifyCsv(rows: string[][], delim: string): string {
  return rows.map(r => r.join(delim)).join('\n');
}

// 载入预览（优先 previewURL，失败回退 download）
async function load() {
  loading.value = true;
  error.value = '';
  revoke();
  try {
    let blob: Blob | null = null;

    // 1) 预览URL
    try {
      const resp = await documentsApi.getPreviewUrl(id);
      const raw = (resp as any)?.data?.previewUrl || (resp as any)?.previewUrl || '';
      if (raw) {
        const absUrl = computeAbsUrl(raw);
        blob = await http.get<Blob>(absUrl, undefined, { responseType: 'blob' });
      }
    } catch {
      // ignore
    }

    // 2) 回退下载
    if (!blob) {
      blob = await documentsApi.downloadDocument(id);
    }

    // 判定类型
    const name = (route.query.name as string) || fileName.value || id;
    const contentType = blob?.type || '';
    const k = inferKind(name, contentType);
    kind.value = k;

    if (k === 'image' || k === 'pdf' || k === 'other') {
      objectUrl.value = URL.createObjectURL(blob);
    } else if (k === 'text') {
      textContent.value = await blob.text();
    } else if (k === 'csv') {
      const rawText = await blob.text();
      // 自动识别分隔符
      if (name.toLowerCase().endsWith('.tsv')) csvDelim.value = '\t';
      else if (/tab\-separated|tsv/i.test(contentType)) csvDelim.value = '\t';
      else csvDelim.value = rawText.includes('\t') && !rawText.includes(',') ? '\t' : ',';
      csvRows.value = parseCsv(rawText, csvDelim.value);
    } else if (k === 'word' || k === 'excel') {
      objectUrl.value = ''; // 占位提示用 PreviewFrame 展示
    }

    if (!fileName.value || fileName.value === '未命名文件') {
      fileName.value = name || id;
    }
  } catch (e: any) {
    error.value = e?.message || '加载失败';
  } finally {
    loading.value = false;
  }
}

// 供 PreviewFrame 使用的 kind
const previewKind = computed(() => {
  if (kind.value === 'image' || kind.value === 'pdf') return kind.value;
  return 'other';
});

const absSrc = computed(() => computeAbsUrl(`/api/documents/${id}/download?inline=1`));
const onlyofficeEnabled = computed(() => !!(import.meta as any).env?.VITE_ONLYOFFICE_URL);

// 导航
function goBack() {
  if (window.history.length > 1) router.back();
  else router.push({ name: 'Documents' });
}

// 下载
async function downloadCurrent() {
  const name = fileName.value || 'file';
  if (kind.value === 'text') {
    const blob = new Blob([textContent.value || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, name);
    URL.revokeObjectURL(url);
    return;
  }
  if (kind.value === 'csv') {
    const csvText = stringifyCsv(csvRows.value, csvDelim.value);
    const mime = csvDelim.value === '\t' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8';
    const blob = new Blob([csvText], { type: mime });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, name);
    URL.revokeObjectURL(url);
    return;
  }
  if (objectUrl.value) {
    triggerDownload(objectUrl.value, name);
    return;
  }
  try {
    const blob = await documentsApi.downloadDocument(id);
    const url = URL.createObjectURL(blob);
    triggerDownload(url, name);
    URL.revokeObjectURL(url);
  } catch (e) {
    // 下载失败可提示
  }
}

function triggerDownload(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
}

// 编辑模式切换与能力
const canEdit = computed(() => (kind.value === 'text' || kind.value === 'csv') || (onlyofficeEnabled.value && (kind.value === 'word' || kind.value === 'excel')));
const canSave = computed(() => mode.value === 'edit' && (kind.value === 'text' || kind.value === 'csv'));
const canDownload = computed(() => !!objectUrl.value || kind.value === 'text' || kind.value === 'csv' || kind.value === 'word' || kind.value === 'excel');
function toggleMode() {
  if (!canEdit.value) return;
  mode.value = mode.value === 'edit' ? 'preview' : 'edit';
}

// 保存为新版本（上传新文件到同父目录）
async function saveAsNewVersion() {
  try {
    if (!canSave.value) return;

    // 查询父目录
    const doc = await documentsApi.getDocument(id);
    const parentId = (doc as any)?.parentId || undefined;

    let blob: Blob;
    let name = fileName.value || '未命名文件';

    if (kind.value === 'text') {
      blob = new Blob([textContent.value || ''], { type: 'text/plain;charset=utf-8' });
      if (!/\.(txt|md|json|xml|log|ini|js|ts|css|html)$/i.test(name)) {
        name = name + '.txt';
      }
    } else if (kind.value === 'csv') {
      const csvText = stringifyCsv(csvRows.value, csvDelim.value);
      const mime = csvDelim.value === '\t' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8';
      blob = new Blob([csvText], { type: mime });
      if (!/\.(csv|tsv)$/i.test(name)) {
        name = name + (csvDelim.value === '\t' ? '.tsv' : '.csv');
      }
    } else {
      return;
    }

    const file = new File([blob], name, { type: blob.type });
    await documentsApi.uploadDocument({ file, parentId });
    alert('已保存为新版本（新文件）');
  } catch (e: any) {
    alert('保存失败：' + (e?.message || '未知错误'));
  }
}

onMounted(load);
onBeforeUnmount(revoke);
</script>

<style scoped>
.doc-editor-page { position: relative; display: flex; flex-direction: column; height: calc(100vh - 64px); background: #fff; }
.doc-editor__header { flex: 0 0 auto; display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; border-bottom: 1px solid #f0f0f0; background: #fafafa; }
.doc-editor__header .left { display: flex; align-items: center; gap: 10px; }
.doc-editor__header .right { display: flex; align-items: center; gap: 8px; }
.title { max-width: 50vw; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; color: #111827; }
.tag { font-size: 12px; color: #6b7280; }

.doc-editor__body { flex: 1 1 auto; display: flex; align-items: stretch; justify-content: center; background: #fff; }
.state { padding: 24px; color: #374151; }
.state.error { color: #b91c1c; }

.btn { padding: 6px 10px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; color: #111827; cursor: pointer; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn.btn-primary { border-color: #2563eb; color: #fff; background: #2563eb; }
</style>