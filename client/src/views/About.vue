<template>
  <div class="about-container">
    <div class="back-button-container">
      <el-button type="primary" @click="goBack" class="back-button">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
    </div>
    <el-card class="about-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <el-icon class="header-icon"><InfoFilled /></el-icon>
          <span class="header-title">关于本应用</span>
        </div>
      </template>
      
      <div class="about-content">
        <div class="app-info">
          <h2 class="ellipse-title">项目管理系统</h2>
          <p class="description">
            这是一个基于 Vue 3、TypeScript 和 Element Plus 构建的现代化项目管理应用程序。
            旨在为团队提供全面的项目管理、任务跟踪和用户协作解决方案。
          </p>
        </div>
        
        <el-divider />
        
        <div class="features">
          <h3>主要功能</h3>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="feature-item">
                <el-icon class="feature-icon"><Management /></el-icon>
                <div class="feature-text">
                  <h4>项目管理</h4>
                  <p>创建、编辑和跟踪项目进度</p>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="feature-item">
                <el-icon class="feature-icon"><List /></el-icon>
                <div class="feature-text">
                  <h4>任务管理</h4>
                  <p>分配任务、设置优先级和截止日期</p>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="feature-item">
                <el-icon class="feature-icon"><User /></el-icon>
                <div class="feature-text">
                  <h4>用户管理</h4>
                  <p>管理团队成员和权限设置</p>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="feature-item">
                <el-icon class="feature-icon"><DataAnalysis /></el-icon>
                <div class="feature-text">
                  <h4>数据分析</h4>
                  <p>实时仪表盘和项目统计报告</p>
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
        
        <el-divider />
        
        <div class="tech-stack">
          <h3>技术栈</h3>
          <div class="tech-tags">
            <el-tag type="primary" size="large">Vue 3</el-tag>
            <el-tag type="success" size="large">TypeScript</el-tag>
            <el-tag type="info" size="large">Element Plus</el-tag>
            <el-tag type="warning" size="large">Vue Router</el-tag>
            <el-tag type="danger" size="large">Vuex</el-tag>
            <el-tag size="large">Axios</el-tag>
          </div>
        </div>
        
        <el-divider />
        
        <div class="version-info">
          <el-descriptions title="版本信息" :column="2" border>
            <el-descriptions-item label="应用版本">v1.0.0</el-descriptions-item>
            <el-descriptions-item label="构建时间">{{ buildTime }}</el-descriptions-item>
            <el-descriptions-item label="Vue 版本">{{ vueVersion }}</el-descriptions-item>
            <el-descriptions-item label="Element Plus">{{ elementVersion }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';
import { InfoFilled, Management, List, User, DataAnalysis, ArrowLeft } from '@element-plus/icons-vue';

export default defineComponent({
  name: 'About',
  components: {
    InfoFilled,
    Management,
    List,
    User,
    DataAnalysis,
    ArrowLeft
  },
  setup() {
    const buildTime = ref(new Date().toLocaleDateString('zh-CN'));
    const vueVersion = ref('3.x');
    const elementVersion = ref('2.x');
    
    const goBack = () => {
      // 如果有历史记录则返回上一页，否则跳转到首页
      if (window.history.length > 1) {
        window.history.back();
      } else {
        // 可以根据需要修改为跳转到仪表盘或其他页面
        window.location.href = '/';
      }
    };
    
    return {
      buildTime,
      vueVersion,
      elementVersion,
      goBack
    };
  }
});
</script>

<style scoped>
.about-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.back-button-container {
  margin-bottom: 20px;
}

.back-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.back-button:hover {
  transform: translateX(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}

.about-card {
  border-radius: 12px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-icon {
  font-size: 20px;
  color: var(--el-color-primary);
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.about-content {
  padding: 20px 0;
}

.app-info {
  text-align: center;
  margin-bottom: 30px;
}

.app-info h2 {
  color: var(--el-text-color-primary);
  margin-bottom: 16px;
  font-size: 28px;
  font-weight: 600;
}

.description {
  color: var(--el-text-color-regular);
  font-size: 16px;
  line-height: 1.6;
  max-width: 600px;
  margin: 0 auto;
}

.features h3,
.tech-stack h3 {
  color: var(--el-text-color-primary);
  margin-bottom: 20px;
  font-size: 20px;
  font-weight: 600;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  background: var(--el-bg-color-page);
  margin-bottom: 16px;
  transition: all 0.3s ease;
}

.feature-item:hover {
  background: var(--el-color-primary-light-9);
  transform: translateY(-2px);
}

.feature-icon {
  font-size: 24px;
  color: var(--el-color-primary);
  margin-top: 4px;
}

.feature-text h4 {
  color: var(--el-text-color-primary);
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
}

.feature-text p {
  color: var(--el-text-color-regular);
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.tech-tags .el-tag {
  padding: 8px 16px;
  font-weight: 500;
}

.version-info {
  margin-top: 20px;
}

.el-divider {
  margin: 30px 0;
}

@media (max-width: 768px) {
  .about-container {
    padding: 10px;
  }
  
  .app-info h2 {
    font-size: 24px;
  }
  
  .description {
    font-size: 14px;
  }
  
  .tech-tags {
    justify-content: flex-start;
  }
}
</style>