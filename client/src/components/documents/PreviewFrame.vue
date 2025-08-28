<template>
  <div class="preview-frame">
    <!-- 鍥剧墖锛氬甫缂╂斁銆佸钩绉汇€佹棆杞?-->
    <div
      v-if="kind === 'image'"
      class="image-viewer"
      ref="viewerRef"
      @wheel.prevent="onWheel"
      @mousedown="onMouseDown"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
      @mousemove="onMouseMove"
      @dblclick="onDblClick"
      tabindex="0"
    >
      <div class="toolbar">
        <button class="btn" @click="fitToScreen">閫傚簲(F)</button>
        <button class="btn" @click="resetZoom">100%(0)</button>
        <button class="btn" @click="zoomOut">-</button>
        <button class="btn" @click="zoomIn">+</button>
        <button class="btn" @click="rotateCW">鏃嬭浆鈫?R)</button>
        <button class="btn" @click="resetPan">閲嶇疆骞崇Щ(H)</button>
        <button class="btn" :disabled="!canDownload" @click="$emit('download')">涓嬭浇</button>
      </div>
      <div
        class="canvas"
        :style="canvasStyle"
      >
        <img
          v-if="src"
          ref="imgRef"
          class="img"
          :src="src"
          alt="棰勮"
          @load="onImageLoaded"
          draggable="false"
        />
      </div>
    </div>

    <!-- PDF -->
    <embed
      v-else-if="kind === 'pdf'"
      class="preview-embed"
      :src="src"
      type="application/pdf"
    />

    <!-- Word/Excel 鍗犱綅锛堥€氬父鐢?OfficeEditor 澶勭悊锛岃繖閲屼繚鐣欏厹搴曪級 -->
    <div v-else-if="kind === 'word' || kind === 'excel'" class="state">
      <p>当前类型（{{ kindLabel }}）暂未提供内置在线编辑。</p>
      <p>建议方案：</p>
      <ul class="suggest">
        <li>下载后使用本地 Office 编辑</li>
        <li>或后续配置 OnlyOffice/Microsoft 365 实现在线编辑（前端已预留接入位点）</li>
      </ul>
      <div class="actions">
        <button class="btn btn-primary" :disabled="!canDownload" @click="$emit('download')">下载本地编辑</button>
      </div>
    </div>

    <!-- 鍏朵粬绫诲瀷 -->
    <div v-else class="state">
      鏆備笉鏀寔鍦ㄧ嚎棰勮璇ョ被鍨嬶紝鎮ㄥ彲浠ヤ笅杞藉悗鏌ョ湅銆?
      <div class="actions">
        <button class="btn" :disabled="!canDownload" @click="$emit('download')">涓嬭浇</button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps<{
  kind: 'image' | 'pdf' | 'word' | 'excel' | 'other';
  src?: string;
  canDownload?: boolean;
}>();

defineEmits<{
  (e: 'download'): void;
}>();

const kindLabel = computed(() => {
  switch (props.kind) {
    case 'word': return 'Word 鏂囨。';
    case 'excel': return 'Excel 琛ㄦ牸';
    default: return props.kind;
  }
});

// 鍥剧墖浜や簰鐘舵€?
const viewerRef = ref<HTMLElement | null>(null);
const imgRef = ref<HTMLImageElement | null>(null);

const scale = ref(1);
const translate = ref({ x: 0, y: 0 });
const angle = ref(0); // 鏃嬭浆瑙掑害锛堝害锛?
const isPanning = ref(false);
const start = ref({ x: 0, y: 0 });
const startTranslate = ref({ x: 0, y: 0 });
const natural = ref({ w: 0, h: 0 });
const fitScale = ref(1);
const fitMode = ref(true); // 澶勪簬閫傚簲妯″紡鏃讹紝绐楀彛 resize 浼氳嚜鍔ㄩ噸鏂伴€傚簲

const MIN_SCALE = 0.1;
const MAX_SCALE = 8;
const STEP = 0.1;

const canvasStyle = computed(() => {
  return {
    transform: `translate(${translate.value.x}px, ${translate.value.y}px) rotate(${angle.value}deg) scale(${scale.value})`
  };
});

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

function getViewerSize() {
  const v = viewerRef.value;
  if (!v) return { w: window.innerWidth, h: window.innerHeight };
  const rect = v.getBoundingClientRect();
  return { w: rect.width, h: rect.height };
}

function computeFitScale() {
  const { w: vw, h: vh } = getViewerSize();
  const { w, h } = natural.value;
  if (!w || !h) return 1;
  // 鏃嬭浆 90/270 鏃跺楂樹簰鎹?
  const a = ((angle.value % 180) + 180) % 180;
  const cw = (a === 90) ? h : w;
  const ch = (a === 90) ? w : h;
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.min(vw / cw, vh / ch)));
}

function applyZoomAtPoint(newScale: number, clientX: number, clientY: number) {
  // 浠ラ紶鏍囦綅缃负閿氱偣缂╂斁锛屼繚鎸佽鐐瑰湪灞忓箷浣嶇疆涓嶅彉
  const v = viewerRef.value;
  if (!v) {
    scale.value = newScale;
    return;
  }
  const rect = v.getBoundingClientRect();
  const m = { x: clientX - rect.left, y: clientY - rect.top };
  const c = { x: rect.width / 2, y: rect.height / 2 };
  const sOld = scale.value;
  const sNew = clamp(newScale, MIN_SCALE, MAX_SCALE);
  if (sOld === 0) {
    scale.value = sNew;
    return;
  }
  // T' = T + (1 - sNew/sOld) * (m - c - T)
  const k = 1 - sNew / sOld;
  translate.value = {
    x: translate.value.x + k * (m.x - c.x - translate.value.x),
    y: translate.value.y + k * (m.y - c.y - translate.value.y)
  };
  scale.value = sNew;
  fitMode.value = false;
}

function onImageLoaded() {
  const img = imgRef.value;
  if (!img) return;
  natural.value = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  fitToScreen();
}

function fitToScreen() {
  fitScale.value = computeFitScale();
  scale.value = fitScale.value;
  translate.value = { x: 0, y: 0 };
  fitMode.value = true;
}

function resetZoom() {
  scale.value = 1;
  translate.value = { x: 0, y: 0 };
  fitMode.value = false;
}

function zoomIn() {
  const v = viewerRef.value;
  const rect = v?.getBoundingClientRect();
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  applyZoomAtPoint(scale.value + STEP, cx, cy);
}

function zoomOut() {
  const v = viewerRef.value;
  const rect = v?.getBoundingClientRect();
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  applyZoomAtPoint(scale.value - STEP, cx, cy);
}

function onWheel(e: WheelEvent) {
  const delta = e.deltaY > 0 ? -STEP : STEP;
  applyZoomAtPoint(scale.value + delta, e.clientX, e.clientY);
}

function onMouseDown(e: MouseEvent) {
  if (e.button !== 0) return;
  isPanning.value = true;
  start.value = { x: e.clientX, y: e.clientY };
  startTranslate.value = { ...translate.value };
  // 闃绘鏂囨湰閫夋嫨
  (e.currentTarget as HTMLElement).classList.add('panning');
}

function onMouseMove(e: MouseEvent) {
  if (!isPanning.value) return;
  const dx = e.clientX - start.value.x;
  const dy = e.clientY - start.value.y;
  translate.value = {
    x: startTranslate.value.x + dx,
    y: startTranslate.value.y + dy
  };
  fitMode.value = false;
}

function onMouseUp(e?: MouseEvent) {
  isPanning.value = false;
  const el = viewerRef.value;
  if (el) el.classList.remove('panning');
}

function onDblClick(e: MouseEvent) {
  // 鍦ㄩ€傚簲涓?00%涔嬮棿鍒囨崲锛屼娇鐢ㄥ弻鍑讳綅缃负閿氱偣
  const targetScale = Math.abs(scale.value - fitScale.value) < 0.02 ? 1 : computeFitScale();
  applyZoomAtPoint(targetScale, e.clientX, e.clientY);
}

function rotateCW() {
  angle.value = (angle.value + 90) % 360;
  // 鑻ュ浜庨€傚簲妯″紡锛屾棆杞悗閲嶆柊閫傞厤
  if (fitMode.value) {
    fitToScreen();
  }
}

function rotateCCW() {
  angle.value = (angle.value + 270) % 360;
  if (fitMode.value) {
    fitToScreen();
  }
}

function resetPan() {
  translate.value = { x: 0, y: 0 };
}

// 閿洏蹇嵎閿細R 鏃嬭浆锛孲hift+R 閫嗘椂閽堬紱H 閲嶇疆骞崇Щ锛? 100%锛汧 閫傚簲
function onKeyDown(e: KeyboardEvent) {
  if (props.kind !== 'image') return;
  // 浠呭湪 viewer 鍦ㄦ枃妗ｄ腑鏃跺搷搴?
  if (!viewerRef.value) return;
  switch (e.key) {
    case 'r':
    case 'R': {
      if (e.shiftKey) rotateCCW();
      else rotateCW();
      e.preventDefault();
      break;
    }
    case 'h':
    case 'H': {
      resetPan();
      e.preventDefault();
      break;
    }
    case '0': {
      resetZoom();
      e.preventDefault();
      break;
    }
    case 'f':
    case 'F': {
      fitToScreen();
      e.preventDefault();
      break;
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  // 绐楀彛灏哄鍙樺寲鏃讹紝閫傚簲妯″紡鑷姩閲嶇畻
  const onResize = () => {
    if (fitMode.value) {
      fitToScreen();
    }
  };
  window.addEventListener('resize', onResize);
  (window as any).__pf_resize__ = onResize;
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  const onResize = (window as any).__pf_resize__;
  if (onResize) window.removeEventListener('resize', onResize);
});
</script>

<style scoped>
.preview-frame { width: 100%; height: 100%; display: flex; }
.state { padding: 24px; color: #374151; align-self: center; margin: 0 auto; }
.suggest { margin: 6px 0 10px 16px; color: #4b5563; }
.suggest li { list-style: disc; }
.actions { margin-top: 8px; display: flex; gap: 8px; justify-content: center; }

.image-viewer { position: relative; width: 100%; height: 100%; background: #111; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.image-viewer:focus { outline: none; }
.image-viewer.panning, .image-viewer.panning * { cursor: grabbing !important; }
.canvas { will-change: transform; transform-origin: center center; transition: transform .05s linear; }
.img { user-select: none; -webkit-user-drag: none; display: block; max-width: none; max-height: none; cursor: grab; }

.toolbar {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  background: rgba(0,0,0,.4);
  padding: 6px 8px;
  border-radius: 8px;
  z-index: 2;
}
.toolbar .btn { padding: 6px 10px; border: 1px solid #e5e7eb33; border-radius: 6px; background: #ffffff22; color: #fff; cursor: pointer; }
.toolbar .btn:disabled { opacity: .5; cursor: not-allowed; }

.preview-embed { width: 100%; height: 100%; border: none; background: #fff; }
.btn { padding: 6px 10px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; color: #111827; cursor: pointer; }
.btn.btn-primary { border-color: #2563eb; color: #fff; background: #2563eb; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
</style>
