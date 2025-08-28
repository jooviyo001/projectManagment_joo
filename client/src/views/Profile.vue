<template>
  <div class="profile-container">
    <el-card class="profile-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button 
              @click="goBack" 
              class="back-button"
              :icon="ArrowLeft"
              plain
            >
              返回
            </el-button>
            <h2 class="ellipse-title">个人资料</h2>
          </div>
        </div>
      </template>
      
      <div class="profile-content">
        <div class="profile-avatar">
          <el-avatar :size="100" :src="profileAvatarSrc" @error="onProfileAvatarError">
            {{ (userInfo.name || userInfo.username || '用').charAt(0) }}
          </el-avatar>
          <div class="avatar-actions">
            <el-button type="primary" size="small" class="mt-2" @click="showAvatarSelector = true">系统头像</el-button>
            <el-button size="small" class="mt-2" @click="triggerFileSelect">上传头像</el-button>
          </div>
          <input ref="fileInputRef" type="file" accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp" @change="onFileChange" style="display:none" />
        </div>
        
        <el-form :model="userInfo" label-width="100px" class="profile-form">
          <el-form-item label="用户名">
            <el-input v-model="userInfo.username"></el-input>
          </el-form-item>
          
          <el-form-item label="姓名">
            <el-input v-model="userInfo.name"></el-input>
          </el-form-item>
          
          <el-form-item label="角色">
            <el-input v-model="userInfo.role" disabled></el-input>
          </el-form-item>
          
          <el-form-item label="邮箱">
            <el-input v-model="userInfo.email"></el-input>
          </el-form-item>
          
          <el-form-item label="手机号">
            <el-input v-model="userInfo.phone"></el-input>
          </el-form-item>
          
          <el-form-item label="职位">
            <el-input v-model="userInfo.position" disabled></el-input>
          </el-form-item>
          
          <el-form-item label="部门">
            <el-input v-model="userInfo.department_name" disabled></el-input>
          </el-form-item>
          
          <el-form-item label="账户状态">
            <el-tag :type="userInfo.is_active ? 'success' : 'danger'">
              {{ userInfo.is_active ? '已激活' : '未激活' }}
            </el-tag>
            <el-tag :type="userInfo.is_verified ? 'success' : 'warning'" class="ml-2">
              {{ userInfo.is_verified ? '已验证' : '未验证' }}
            </el-tag>
          </el-form-item>
          
          <el-form-item label="最后登录">
            <el-input :value="formatDate(userInfo.last_login)" disabled></el-input>
          </el-form-item>
          
          <el-form-item label="创建时间">
            <el-input :value="formatDate(userInfo.created_at)" disabled></el-input>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="saveProfile">保存</el-button>
            <el-button @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-card>
    
    <el-card class="password-card mt-4">
      <template #header>
        <div class="card-header">
          <h2>修改密码</h2>
        </div>
      </template>
      
      <el-form :model="passwordForm" label-width="100px" class="password-form">
        <el-form-item label="当前密码">
          <el-input v-model="passwordForm.currentPassword" type="password" show-password></el-input>
        </el-form-item>
        
        <el-form-item label="新密码">
          <el-input v-model="passwordForm.newPassword" type="password" show-password></el-input>
        </el-form-item>
        
        <el-form-item label="确认新密码">
          <el-input v-model="passwordForm.confirmPassword" type="password" show-password></el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="changePasswordHandler">修改密码</el-button>
          <el-button @click="resetPasswordForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 头像选择对话框 -->
    <el-dialog v-model="showAvatarSelector" title="选择头像" width="600px" center>
      <div class="avatar-selector">
        <div class="avatar-grid">
          <div 
            v-for="(avatar, index) in systemAvatars" 
            :key="index"
            class="avatar-item"
            :class="{ 'selected': selectedAvatar === avatar.value }"
            @click="selectAvatar(avatar.value)"
          >
            <el-avatar :size="80" :src="avatar.url" />
            <div class="avatar-name">{{ avatar.name }}</div>
          </div>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showAvatarSelector = false">取消</el-button>
          <el-button type="primary" @click="confirmAvatarChange">确认</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue';
import { useStore } from 'vuex';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Check } from '@element-plus/icons-vue';
import { getCurrentUser, updateProfile, changePassword } from '@/api/auth';
import { User } from '@/types';
import { getSystemAvatars, getAvatarUrl as getAvatarUrlUtil } from '@/utils/avatarUtils';
import { resolveAvatarUrl } from '@/utils/avatar';
import { formatDate as formatDateTime } from '@/utils/date';
import { uploadImage } from '@/api/upload';

const router = useRouter();
const store = useStore();

// 响应式数据
const userInfo = ref({
  id: '',
  username: '',
  name: '',
  email: '',
  phone: '',
  role: '',
  position: '',
  department_name: '',
  avatar: 'initial_avatar', // 默认头像
  is_active: true,
  is_verified: false,
  last_login: '',
  created_at: '',
  updated_at: '' // 添加 updated_at 属性
});

// 密码表单
const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
});

// 头像选择器状态
const showAvatarSelector = ref(false);
const selectedAvatar = ref('');

/* 自定义头像上传（前端校验：≤2MB，仅 JPG/PNG/WEBP/GIF） */
const fileInputRef = ref<HTMLInputElement | null>(null);
const ALLOWED_TYPES = ['image/jpeg','image/jpg','image/png','image/webp','image/gif','image/bmp'];
const MAX_SIZE = 2 * 1024 * 1024;

const triggerFileSelect = () => {
  fileInputRef.value?.click();
};

const onFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files && input.files[0];
  if (!file) return;
  if (!ALLOWED_TYPES.includes(file.type)) {
    showErrorToast('仅支持 JPG/PNG/WEBP/GIF 图片');
    input.value = '';
    return;
  }
  if (file.size > MAX_SIZE) {
    showErrorToast('图片大小不能超过 2MB');
    input.value = '';
    return;
  }
  try {
    const resp = await uploadImage(file as File);
    const url = (resp as any)?.data?.url || (resp as any)?.data?.data?.url || '';
    if (!url) throw new Error('上传响应缺少URL');
    const version = Date.now();
    await updateProfile({ avatar: url });
    await store.dispatch('refreshUserInfo');
    userInfo.value.avatar = url;
    userInfo.value.updated_at = String(version);
    showSuccessToast('头像上传成功');
  } catch (err) {
    console.error('上传头像失败', err);
    showErrorToast('上传头像失败');
  } finally {
    input.value = '';
  }
};

/* 将任意资源 URL 拉取为 File；若为 SVG 自动转 PNG 以满足后端白名单 */
const svgToPngFile = (svgBlob: Blob, filename: string): Promise<File> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); return reject(new Error('canvas 错误')); }
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob((pngBlob) => {
        URL.revokeObjectURL(url);
        if (!pngBlob) return reject(new Error('SVG 转 PNG 失败'));
        resolve(new File([pngBlob], filename, { type: 'image/png' }));
      }, 'image/png', 0.92);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG 加载失败')); };
    img.src = url;
  });
};

const fetchUrlAsFile = async (url: string, filename: string): Promise<File> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('获取系统头像失败');
  const blob = await res.blob();
  if (blob.type === 'image/svg+xml') {
    return await svgToPngFile(blob, filename.replace(/\.\w+$/, '') + '.png');
  }
  return new File([blob], filename, { type: blob.type || 'image/png' });
};

// 监听头像选择器状态，当打开时初始化 selectedAvatar
watch(showAvatarSelector, (val) => {
  if (val) {
    selectedAvatar.value = userInfo.value.avatar;
  }
});

// 系统默认头像列表
const systemAvatars = ref(getSystemAvatars());

/* 统一头像解析 + 缓存破坏 */
const profileAvatarSrc = ref<string>('');
watch(
  () => [userInfo.value.avatar, userInfo.value.updated_at],
  () => {
    profileAvatarSrc.value = resolveAvatarUrl(
      { avatar: userInfo.value.avatar, updated_at: userInfo.value.updated_at } as any
    ) || '';
  },
  { immediate: true }
);
const onProfileAvatarError = () => { profileAvatarSrc.value = ''; };

// 获取头像URL（系统头像面板用）
const getAvatarUrl = (avatarValue: string) => {
  return getAvatarUrlUtil(avatarValue, userInfo.value.name);
};

// 选择头像
const selectAvatar = (avatarValue: string) => {
  selectedAvatar.value = avatarValue;
};

// 确认头像更改
const confirmAvatarChange = async () => {
  if (!selectedAvatar.value) return;
  try {
    // 将系统头像资源上传到存储，再更新用户头像字段
    const assetUrl = getAvatarUrlUtil(selectedAvatar.value, userInfo.value.name);
    const filename = selectedAvatar.value + (/\.\w+$/.test(selectedAvatar.value) ? '' : '.png');
    const file = await fetchUrlAsFile(assetUrl, filename);
    if (!ALLOWED_TYPES.includes(file.type)) {
      // 理论上已处理SVG转PNG，这里再次兜底提示
      showErrorToast('系统头像格式不支持，已尝试转换');
    }
    const resp = await uploadImage(file);
    const url = (resp as any)?.data?.url || (resp as any)?.data?.data?.url || '';
    if (!url) throw new Error('上传响应缺少URL');
    const version = Date.now();
    await updateProfile({ avatar: url });
    await store.dispatch('refreshUserInfo');
    userInfo.value.avatar = url;
    userInfo.value.updated_at = String(version);
    showSuccessToast('头像更新成功');
    showAvatarSelector.value = false;
  } catch (e) {
    console.error('设置系统头像失败', e);
    showErrorToast('设置系统头像失败');
  }
};

// 获取用户信息
const getUserInfo = async () => {
  try {
    // 主动调用/auth/me接口获取最新的用户信息
    const response = await getCurrentUser();
    // 处理后端返回的数据结构
    if (response.data) {
      userInfo.value = {
        id: response.data.id || '',
        username: response.data.username || '',
        name: response.data.name || '',
        email: response.data.email || '',
        phone: response.data.phone || '',
        role: response.data.role || '',
        position: response.data.position || '',
        department_name: response.data.department || '',
        avatar: response.data.avatar || (response.data.name ? 'initial_avatar' : 'avatar1'), // 设置默认头像
        is_active: response.data.is_active || false,
        is_verified: response.data.is_verified || false,
        last_login: response.data.last_login || '',
        created_at: response.data.created_at || '',
        updated_at: response.data.updated_at || ''
      };
      store.commit('SET_USER', response.data);
    }
  } catch (error) {
    showErrorToast('获取用户信息失败');
  }
};

// 保存个人资料
const saveProfile = async () => {
  try {
    console.log('Current userInfo.name before save:', userInfo.value.name);
    const profileData: any = {};
    // 遍历 userInfo.value，只包含有值的字段
    for (const key in userInfo.value) {
      if (Object.prototype.hasOwnProperty.call(userInfo.value, key)) {
        const value = (userInfo.value as any)[key];
        // 排除 id, created_at, updated_at, last_login 等不应由前端修改的字段
        if (key !== 'id' && key !== 'created_at' && key !== 'updated_at' && key !== 'last_login') {
          (profileData as any)[key] = value;
        }
      }
    }

    // 确保 avatar 字段被正确传递，即使为空字符串
    if (!profileData.avatar) {
      profileData.avatar = '';
    }

    // 确保 is_active 和 is_verified 字段被正确传递
    if (typeof profileData.is_active === 'undefined') {
      profileData.is_active = false;
    }
    if (typeof profileData.is_verified === 'undefined') {
      profileData.is_verified = false;
    }

    // 确保 role 字段被正确传递，如果为空则默认为 'user'
    if (!profileData.role) {
      profileData.role = 'user';
    }
    console.log('Sending profile data:', profileData);
    await updateProfile(profileData);
    store.commit('SET_USER', userInfo.value);
    showSuccessToast('个人资料保存成功');
  } catch (error) {
    console.error('Error saving profile:', error);
    showErrorToast('保存个人资料失败');
  }
};

// 修改密码
const changePasswordHandler = async () => {
  const { currentPassword, newPassword, confirmPassword } = passwordForm.value;

  if (!currentPassword || !newPassword || !confirmPassword) {
    showErrorToast('所有密码字段均不能为空');
    return;
  }

  if (newPassword !== confirmPassword) {
    showErrorToast('两次输入的新密码不一致');
    return;
  }

  if (currentPassword === newPassword) {
    showErrorToast('新密码不能与当前密码相同');
    return;
  }

  // 密码格式校验：必须包含英文和数字
  const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).+$/;
  if (!passwordRegex.test(newPassword)) {
    showErrorToast('新密码必须包含字母和数字');
    return;
  }
  
  try {
    await changePassword({
      currentPassword: currentPassword,
      newPassword: newPassword
    });
    showSuccessToast('密码修改成功');
    resetPasswordForm();
  } catch (error) {
    showErrorToast('密码修改失败');
  }
};

// 重置表单
const resetForm = () => {
  getUserInfo();
};

// 重置密码表单
const resetPasswordForm = () => {
  passwordForm.value = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };
};

// 格式化日期
const formatDate = (dateString: string) => {
  if (!dateString) return '-';
  return formatDateTime(dateString, 'YYYY-MM-DD HH:mm:ss');
};

// 返回上一页
const goBack = () => {
  router.go(-1);
};

// 组件挂载时获取用户信息
onMounted(() => {
  getUserInfo();
});
</script>

<style scoped>
.profile-container {
  max-width: 800px;
  margin: 20px auto;
  padding: 0 20px;
}

.profile-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.profile-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.mt-2 {
  margin-top: 8px;
}

.mt-4 {
  margin-top: 16px;
}

.ml-2 {
  margin-left: 8px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-button {
  font-size: 14px;
}

.header-left h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

/* 头像选择器样式 */
.avatar-selector {
  padding: 20px 0;
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 20px;
  justify-items: center;
}

.avatar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px;
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: #f8f9fa;
}

.avatar-item:hover {
  border-color: #409eff;
  background: #ecf5ff;
  transform: translateY(-2px);
}

.avatar-item.selected {
  border-color: #409eff;
  background: #ecf5ff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}

.avatar-name {
  margin-top: 8px;
  font-size: 12px;
  color: #606266;
  text-align: center;
  font-weight: 500;
}

.avatar-item.selected .avatar-name {
  color: #409eff;
  font-weight: 600;
}

@media (max-width: 768px) {
  .profile-container {
    padding: 0 10px;
  }
  
  .avatar-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: 15px;
  }
  
  .avatar-item {
    padding: 10px;
  }
}
</style>