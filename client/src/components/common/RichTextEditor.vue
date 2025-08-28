/**
 * 富文本编辑器
 */
<template>
  <div class="rich-text-editor">
    <Toolbar
      style="border-bottom: 1px solid #ccc"
      :editor="editorRef"
      :defaultConfig="toolbarConfig"
      :mode="mode"
    />
    <Editor
      :style="`height: ${props.height}; overflow-y: hidden;`"
      v-model="valueHtml"
      :defaultConfig="editorConfig"
      :mode="mode"
      @onCreated="handleCreated"
      @onChange="handleChange"
      @onDestroyed="handleDestroyed"
    />
  </div>
</template>

<script setup lang="ts">
import '@wangeditor/editor/dist/css/style.css';
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import { ElMessage } from 'element-plus';
import { getToken } from '@/utils/auth';

// Props
interface Props {
  modelValue: string;
  placeholder?: string;
  height?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请输入内容...',
  height: '300px',
  disabled: false
});

// Emits
interface Emits {
  (e: 'update:modelValue', value: string): void;
  (e: 'change', value: string): void;
}

const emit = defineEmits<Emits>();

// 编辑器实例，必须用 shallowRef
const editorRef = shallowRef();
const valueHtml = ref('');
const mode = 'default'; // 或 'simple'

// 工具栏配置
const toolbarConfig = {
  excludeKeys: [
    'group-video', // 排除视频
    'fullScreen' // 排除全屏
  ]
};

// 编辑器配置
const editorConfig = {
  placeholder: props.placeholder,
  MENU_CONF: {
    // 配置上传图片
    uploadImage: {
      server: `${process.env.VUE_APP_API_URL || '/api/v1'}/uploads/image`,

      fieldName: 'file',
      meta: {},
      metaWithUrl: false,
      headers: {
        Authorization: `Bearer ${getToken()}`
      },
      maxFileSize: 10 * 1024 * 1024, // 10M
      maxNumberOfFiles: 10,
      allowedFileTypes: ['image/*'],
      
      // 自定义插入图片
      customInsert(res: any, insertFn: Function) {
        try {
          console.log('上传响应数据:', res);
          // 兼容字符串和数字类型的状态码
          if (res.code === 200 || res.code === '200') {
            // 获取图片URL
            const imageUrl = res.data.url;
            
            // 确保URL是完整的
            let fullImageUrl;
            if (imageUrl.startsWith('http')) {
              fullImageUrl = imageUrl;
            } else {
              // 如果是相对路径，添加基础URL
              const baseUrl = process.env.VUE_APP_API_URL?.replace('/api/v1', '') || '';
              fullImageUrl = `${baseUrl}${imageUrl}`;
            }
            
            console.log('构建的完整图片URL:', fullImageUrl);
            
            // 插入图片到编辑器
            insertFn(fullImageUrl);
            
            // 确保编辑器获得焦点并触发更新
            setTimeout(() => {
              if (editorRef.value) {
                editorRef.value.focus();
              }
            }, 100);
            
            ElMessage.success('图片上传成功');
          } else {
            ElMessage.error(res.message || '图片上传失败');
          }
        } catch (error) {
          console.error('插入图片失败:', error);
          ElMessage.error('插入图片失败');
        }
      },
      
      // 单个文件上传失败
      onFailed(file: File, res: any) {
        console.error(`${file.name} 上传失败`, res);
        ElMessage.error(`${file.name} 上传失败`);
      },
      
      // 上传错误，或者触发 timeout 超时
      onError(file: File, err: any, res: any) {
        console.error(`${file.name} 上传出错`, err, res);
        ElMessage.error(`${file.name} 上传出错`);
      },
      
      // 上传进度回调
      onProgress(progress: number) {
        // 添加安全检查，避免编辑器未初始化时的错误
        try {
          if (editorRef.value && typeof editorRef.value.showProgressBar === 'function') {
            // 只有当编辑器完全初始化后才显示进度条
          }
        } catch (error) {
          // 忽略进度条相关错误，不影响上传功能
          console.warn('Progress bar error ignored:', error);
        }
      }
    },
    
    // 配置粘贴图片
    uploadImagePaste: {
      server: `${process.env.VUE_APP_API_URL || '/api/v1'}/uploads/image`,

      fieldName: 'file',
      meta: {},
      metaWithUrl: false,
      headers: {
        Authorization: `Bearer ${getToken()}`
      },
      maxFileSize: 10 * 1024 * 1024, // 10M
      
      // 自定义插入图片
      customInsert(res: any, insertFn: Function) {
        try {
          console.log('粘贴图片上传响应数据:', res);
          // 兼容字符串和数字类型的状态码
          if (res.code === 200 || res.code === '200') {
            // 获取图片URL
            const imageUrl = res.data.url;
            
            // 确保URL是完整的
            let fullImageUrl;
            if (imageUrl.startsWith('http')) {
              fullImageUrl = imageUrl;
            } else {
              // 如果是相对路径，添加基础URL
              const baseUrl = process.env.VUE_APP_API_URL?.replace('/api/v1', '') || '';
              fullImageUrl = `${baseUrl}${imageUrl}`;
            }
            
            console.log('粘贴图片构建的完整URL:', fullImageUrl);
            
            // 插入图片到编辑器
            insertFn(fullImageUrl);
            
            // 确保编辑器获得焦点并触发更新
            setTimeout(() => {
              if (editorRef.value) {
                editorRef.value.focus();
              }
            }, 100);
            
            ElMessage.success('图片上传成功');
          } else {
            ElMessage.error(res.message || '图片上传失败');
          }
        } catch (error) {
          console.error('插入粘贴图片失败:', error);
          ElMessage.error('插入粘贴图片失败');
        }
      },
      
      // 单个文件上传失败
      onFailed(file: File, res: any) {
        console.error(`粘贴图片上传失败`, res);
        ElMessage.error('粘贴图片上传失败');
      },
      
      // 上传错误，或者触发 timeout 超时
      onError(file: File, err: any, res: any) {
        console.error(`粘贴图片上传出错`, err, res);
        ElMessage.error('粘贴图片上传出错');
      },
      
      // 上传进度回调
      onProgress(progress: number) {
        // 添加安全检查，避免编辑器未初始化时的错误
        try {
          if (editorRef.value && typeof editorRef.value.showProgressBar === 'function') {
            // 只有当编辑器完全初始化后才显示进度条
          }
        } catch (error) {
          // 忽略进度条相关错误，不影响上传功能
          console.warn('Paste progress bar error ignored:', error);
        }
      }
    }
  }
};

// 组件销毁时，也及时销毁编辑器
onBeforeUnmount(() => {
  const editor = editorRef.value;
  if (editor == null) return;
  editor.destroy();
});

// 编辑器回调函数
const handleCreated = (editor: any) => {
  editorRef.value = editor; // 记录 editor 实例，重要！
};

const handleChange = (editor: any) => {
  const html = editor.getHtml();
  emit('update:modelValue', html);
  emit('change', html);
};

const handleDestroyed = (editor: any) => {
  console.log('editor destroyed', editor);
};

// 监听外部数据变化
watch(() => props.modelValue, (newVal) => {
  if (newVal !== valueHtml.value) {
    valueHtml.value = newVal;
  }
}, { immediate: true });

// 监听禁用状态
watch(() => props.disabled, (newVal) => {
  const editor = editorRef.value;
  if (editor == null) return;
  
  if (newVal) {
    editor.disable();
  } else {
    editor.enable();
  }
});
</script>

<style scoped lang="less">
.rich-text-editor {
  border: 1px solid #ccc;
  border-radius: 4px;
  
  :deep(.w-e-text-placeholder) {
    color: #c0c4cc;
  }
  
  :deep(.w-e-text-container) {
    background-color: #fff;
  }
  
  :deep(.w-e-toolbar) {
    background-color: #fafafa;
    border-bottom: 1px solid #e4e7ed;
  }
  
  :deep(.w-e-text) {
    min-height: 200px;
    padding: 10px;
  }
  
  // 图片样式
  :deep(.w-e-text img) {
    max-width: 100%;
    height: auto;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    margin: 8px 0;
  }
  
  // 粘贴提示样式
  :deep(.w-e-text .paste-tip) {
    color: #909399;
    font-size: 12px;
    margin: 4px 0;
  }
}

// 暗色主题适配
.dark .rich-text-editor {
  :deep(.w-e-text-container) {
    background-color: #2d2d2d;
    color: #fff;
  }
  
  :deep(.w-e-toolbar) {
    background-color: #3a3a3a;
    border-bottom-color: #4a4a4a;
  }
  
  :deep(.w-e-text) {
    background-color: #2d2d2d;
    color: #fff;
  }
}
</style>