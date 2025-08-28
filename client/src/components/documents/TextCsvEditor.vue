<template>
  <div class="text-csv-editor">
    <!-- 文本编辑 -->
    <textarea
      v-if="kind === 'text'"
      v-model="textProxy"
      class="editor"
      :readonly="mode !== 'edit'"
      spellcheck="false"
    ></textarea>

    <!-- CSV/TSV 表格编辑 -->
    <div v-else-if="kind === 'csv'" class="sheet-wrap">
      <div class="sheet-toolbar">
        <button class="btn" @click="addRow" :disabled="mode !== 'edit'">新增行</button>
        <button class="btn" @click="addCol" :disabled="mode !== 'edit'">新增列</button>
        <button class="btn" @click="trimEmpty" :disabled="mode !== 'edit'">清理尾部空行/空列</button>
      </div>
      <div class="sheet-scroller">
        <table class="sheet">
          <tbody>
            <tr v-for="(row, rIdx) in rowsProxy" :key="'r-' + rIdx">
              <td v-for="(cell, cIdx) in row" :key="'c-' + cIdx">
                <div
                  class="cell"
                  :contenteditable="mode === 'edit'"
                  @input="onCellInput($event, rIdx, cIdx)"
                >{{ cell }}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="mode !== 'edit'" class="hint">当前为预览模式，点击“进入编辑”即可编辑表格内容</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

const props = defineProps<{
  mode: 'preview' | 'edit';
  kind: 'text' | 'csv';
  text?: string;
  rows?: string[][];
  delim?: string;
}>();

const emits = defineEmits<{
  (e: 'update:text', v: string): void;
  (e: 'update:rows', v: string[][]): void;
}>();

// 文本 v-model
const textProxy = computed({
  get: () => props.text ?? '',
  set: v => emits('update:text', v)
});

// CSV v-model
const rowsProxy = computed({
  get: () => props.rows ?? [['']],
  set: v => emits('update:rows', v)
});

function onCellInput(e: Event, r: number, c: number) {
  if (props.mode !== 'edit') return;
  const target = e.target as HTMLElement;
  const val = target.innerText.replace(/\n/g, '');
  const next = (rowsProxy.value || []).map(row => row.slice());
  if (!next[r]) next[r] = [];
  next[r][c] = val;
  rowsProxy.value = next;
}

function addRow() {
  if (props.mode !== 'edit') return;
  const cols = rowsProxy.value[0]?.length || 1;
  rowsProxy.value = [...rowsProxy.value, Array(cols).fill('')];
}

function addCol() {
  if (props.mode !== 'edit') return;
  rowsProxy.value = rowsProxy.value.map(r => [...r, '']);
}

function trimEmpty() {
  if (props.mode !== 'edit') return;
  // 清理尾部空列
  let maxCol = 0;
  rowsProxy.value.forEach(r => {
    let last = r.length - 1;
    while (last >= 0 && r[last] === '') last--;
    if (last + 1 > maxCol) maxCol = last + 1;
  });
  let next = rowsProxy.value.map(r => r.slice(0, Math.max(1, maxCol)));
  // 清理尾部空行
  while (next.length > 1) {
    const last = next[next.length - 1];
    const allEmpty = last.every(v => v === '');
    if (allEmpty) next.pop();
    else break;
  }
  rowsProxy.value = next;
}
</script>

<style scoped>
.text-csv-editor { display: contents; }

.editor { width: 100%; height: 100%; padding: 12px; border: none; outline: none; background: #fff; color: #111827; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; font-size: 14px; line-height: 1.5; resize: none; }

.sheet-wrap { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 10px; }
.sheet-toolbar { display: flex; gap: 8px; }
.sheet-scroller { flex: 1; overflow: auto; border: 1px solid #e5e7eb; border-radius: 6px; }
.sheet { width: 100%; border-collapse: collapse; background: #fff; }
.sheet td { border: 1px solid #f3f4f6; min-width: 100px; height: 28px; padding: 0; }
.cell { padding: 4px 6px; min-height: 20px; outline: none; }
.hint { color: #6b7280; font-size: 12px; }

.btn { padding: 6px 10px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; color: #111827; cursor: pointer; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
</style>