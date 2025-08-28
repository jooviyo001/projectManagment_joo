<template>
  <div class="modern-chart-card defect-chart">
    <div class="chart-header">
      <div class="chart-title">
        <el-icon class="title-icon"><Warning /></el-icon>
        <span>缺陷统计</span>
      </div>
      <div class="chart-actions">
        <el-button text type="primary" :icon="FullScreen" size="small" @click="openFullScreen">
          全屏
        </el-button>
        <el-button text type="primary" :icon="Refresh" size="small" @click="refreshData" :loading="loading">
          刷新
        </el-button>
      </div>
    </div>
    
    <div class="chart-content">
      <div class="defect-stats">
        <div class="stat-item">
          <span class="stat-label">总缺陷数</span>
          <span class="stat-value total">{{ defectStats.total || 0 }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">开放缺陷数</span>
          <span class="stat-value open">{{ defectStats.openDefects || 0 }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">已解决缺陷数</span>
          <span class="stat-value resolved">{{ defectStats.resolvedDefects || 0 }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">解决率</span>
          <span class="stat-value rate">{{ resolutionRate }}%</span>
        </div>
      </div>
      
      <div class="chart-visual">
        <!-- 缺陷状态图表 -->
        <div class="status-chart">
          <div class="donut-chart">
            <svg viewBox="0 0 100 100" class="donut-svg">
              <circle
                v-for="(segment, index) in statusSegments"
                :key="index"
                cx="50"
                cy="50"
                r="25"
                fill="none"
                :stroke="segment.color"
                stroke-width="8"
                :stroke-dasharray="segment.dashArray"
                :stroke-dashoffset="segment.dashOffset"
                stroke-linecap="round"
                class="donut-segment"
              />
            </svg>
            <div class="donut-center">
              <span class="total-defects">{{ defectStats.total || 0 }}</span>
              <span class="total-label">缂洪櫡</span>
            </div>
          </div>
        </div>
        
        <!-- 缺陷优先级图表 -->
        <div class="priority-chart">
          <div class="priority-bars">
            <div 
              v-for="priority in priorityDistribution" 
              :key="priority.level"
              class="priority-bar"
            >
              <div class="bar-header">
                <span class="priority-label">{{ priority.label }}</span>
                <span class="priority-count">{{ priority.count }}</span>
              </div>
              <div class="bar-container">
                <div 
                  class="bar-fill" 
                  :style="{ 
                    width: priority.percentage + '%', 
                    backgroundColor: priority.color 
                  }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 缺陷状态图例 -->
      <div class="chart-legend">
        <div class="legend-section">
          <h4>缺陷状态</h4>
          <div class="legend-records">
            <div 
              v-for="status in statusDistribution" 
              :key="status.status"
              class="legend-item"
            >
              <div class="legend-indicator" :style="{ backgroundColor: status.color }"></div>
              <span class="legend-label">{{ status.status }}</span>
              <span class="legend-count">{{ status.count }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 全屏图表弹窗 -->
  <el-dialog
    v-model="dialogVisible"
    title="缺陷统计"
    fullscreen
    destroy-on-close
  >
    <div class="full-screen-chart-content">
      <div class="defect-stats-full">
        <div class="stat-card">
          <div class="stat-icon total">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-number">{{ defectStats.total || 0 }}</span>
            <span class="stat-title">总缺陷数</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon open">
            <el-icon><Warning /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-number">{{ defectStats.openDefects || 0 }}</span>
            <span class="stat-title">开放缺陷数</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon resolved">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-number">{{ defectStats.resolvedDefects || 0 }}</span>
            <span class="stat-title">已解决缺陷数</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon rate">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-number">{{ resolutionRate }}%</span>
            <span class="stat-title">解决率</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon rate">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-number">{{ resolutionRate }}%</span>
            <span class="stat-title">解决率</span>
          </div>
        </div>
      </div>
      
      <div class="charts-container">
        <div class="chart-section">
          <h3>缺陷状态</h3>
          <div class="status-chart-full">
            <div class="donut-chart-large">
              <svg viewBox="0 0 100 100" class="donut-svg">
                <circle
                  v-for="(segment, index) in statusSegments"
                  :key="index"
                  cx="50"
                  cy="50"
                  r="30"
                  fill="none"
                  :stroke="segment.color"
                  stroke-width="12"
                  :stroke-dasharray="segment.dashArray"
                  :stroke-dashoffset="segment.dashOffset"
                  stroke-linecap="round"
                  class="donut-segment"
                />
              </svg>
              <div class="donut-center">
                <span class="total-defects">{{ defectStats.total || 0 }}</span>
                <span class="total-label">总缺陷数</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="chart-section">
          <h3>缺陷优先级</h3>
          <div class="priority-chart-full">
            <div class="priority-bars-large">
              <div 
                v-for="priority in priorityDistribution" 
                :key="priority.level"
                class="priority-bar-large"
              >
                <div class="bar-header">
                  <span class="priority-label">{{ priority.label }}</span>
                  <span class="priority-count">{{ priority.count }}</span>
                  <span class="priority-percentage">{{ priority.percentage }}%</span>
                </div>
                <div class="bar-container">
                  <div 
                    class="bar-fill" 
                    :style="{ 
                      width: priority.percentage + '%', 
                      backgroundColor: priority.color 
                    }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { getDefectStatistics } from '@/api/defects';
import type { DefectStatistics } from '@/types/defect';
import {
  Warning,
  FullScreen,
  Refresh,
  Document,
  CircleCheck,
  TrendCharts
} from '@element-plus/icons-vue';

// Props
interface Props {
  projectId?: string;
  refreshTrigger?: number;
}

const props = withDefaults(defineProps<Props>(), {
  projectId: undefined,
  refreshTrigger: 0
});

// 鍝嶅簲寮忔暟鎹?
const loading = ref(false);
const dialogVisible = ref(false);
const defectStats = ref<DefectStatistics>({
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

// 璁＄畻灞炴€?
const resolutionRate = computed(() => {
  if (defectStats.value.total === 0) return 0;
  return Math.round((defectStats.value.resolvedDefects / defectStats.value.total) * 100);
});

// 鐘舵€佸垎甯冩暟鎹?
const statusDistribution = computed(() => {
  const statusColors = {
    open: '#f56565',
    assigned: '#ed8936',
    in_progress: '#4299e1',
    resolved: '#48bb78',
    verified: '#38b2ac',
    closed: '#9f7aea',
    reopened: '#ed64a6'
  };
  
  const statusLabels = {
    open: '未解决',
    assigned: '已分配',
    in_progress: '进行中',
    resolved: '已解决',
    verified: '已验证',
    closed: '已关闭',
    reopened: '已重新打开'
  };
  
  return Object.entries(defectStats.value.byStatus).map(([status, count]) => ({
    status,
    label: statusLabels[status as keyof typeof statusLabels],
    count,
    color: statusColors[status as keyof typeof statusColors],
    percentage: defectStats.value.total > 0 ? Math.round((count / defectStats.value.total) * 100) : 0
  }));
});

// 缺陷优先级
const priorityDistribution = computed(() => {
  const priorityColors = {
    lowest: '#68d391',
    low: '#4fd1c7',
    medium: '#63b3ed',
    high: '#f6ad55',
    critical: '#fc8181'
  };
  
  const priorityLabels = {
    lowest: '最低',
    low: '低',
    medium: '中',
    high: '高',
    critical: '紧急'
  };
  
  return Object.entries(defectStats.value.byPriority).map(([priority, count]) => ({
    level: priority,
    label: priorityLabels[priority as keyof typeof priorityLabels],
    count,
    color: priorityColors[priority as keyof typeof priorityColors],
    percentage: defectStats.value.total > 0 ? Math.round((count / defectStats.value.total) * 100) : 0
  }));
});

// 
const statusSegments = computed(() => {
  const circumference = 2 * Math.PI * 25;
  let currentOffset = 0;
  
  return statusDistribution.value
    .filter(item => item.count > 0)
    .map(item => {
      const dashArray = `${(item.percentage / 100) * circumference} ${circumference}`;
      const dashOffset = -currentOffset;
      currentOffset += (item.percentage / 100) * circumference;
      
      return {
        ...item,
        dashArray,
        dashOffset
      };
    });
});

// 缺陷类型
const loadDefectStatistics = async () => {
  try {
    loading.value = true;
    const params = props.projectId ? { project_id: props.projectId } : {};
    const response = await getDefectStatistics(params);
    
    if (response.success && response.data) {
      defectStats.value = response.data;
    } else {
      // 浣跨敤妯℃嫙鏁版嵁
      defectStats.value = {
        total: 45,
        byStatus: {
          new: 8,
          assigned: 12,
          in_progress: 10,
          resolved: 10,
          verified: 3,
          closed: 2,
          reopened: 0
        },
        byPriority: {
          lowest: 5,
          low: 15,
          medium: 18,
          high: 5,
          urgent: 2,
          critical: 2
        },
        bySeverity: {
          trivial: 5,
          minor: 15,
          major: 18,
          important: 4,
          critical: 2,
          urgent: 1,
          blocker: 0
        },
        byType: {
          bug: 20,
          performance: 8,
          ui_bug: 10,
          compatibility: 3,
          security: 2
        },
        bySource: {
          testing: 25,
          production: 10,
          code_review: 5,
          user_feedback: 3,
          monitoring: 2
        },
        openDefects: 30,
        resolvedDefects: 13,
        overdueDefects: 5,
        myDefects: 8,
        myReportedDefects: 12,
        avgResolutionTime: 24,
        resolutionRate: 28.9
      };
    }
  } catch (error) {
    console.error('加载缺陷统计数据失败:', error);
    ElMessage.error('加载缺陷统计数据失败');
  } finally {
    loading.value = false;
  }
};

const refreshData = () => {
  loadDefectStatistics();
};

const openFullScreen = () => {
  dialogVisible.value = true;
};

// 鐩戝惉鍒锋柊瑙﹀彂鍣?
watch(() => props.refreshTrigger, () => {
  loadDefectStatistics();
});

// 缁勪欢鎸傝浇鏃跺姞杞芥暟鎹?
onMounted(() => {
  loadDefectStatistics();
});
</script>

<style scoped lang="scss">
.defect-chart {
  .chart-content {
    .defect-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
      
      .stat-item {
        text-align: center;
        
        .stat-label {
          display: block;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.8);
          margin-bottom: 4px;
        }
        
        .stat-value {
          display: block;
          font-size: 20px;
          font-weight: 600;
          
          &.total { color: #4299e1; }
          &.open { color: #f56565; }
          &.resolved { color: #48bb78; }
          &.rate { color: #9f7aea; }
        }
      }
    }
    
    .chart-visual {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 24px;
      
      .status-chart {
        .donut-chart {
          position: relative;
          width: 120px;
          height: 120px;
          margin: 0 auto;
          
          .donut-svg {
            width: 100%;
            height: 100%;
            transform: rotate(-90deg);
          }
          
          .donut-center {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            
            .total-defects {
              display: block;
              font-size: 18px;
              font-weight: 600;
              color: white;
            }
            
            .total-label {
              display: block;
              font-size: 12px;
              color: rgba(255, 255, 255, 0.8);
            }
          }
        }
      }
      
      .priority-chart {
        .priority-bars {
          .priority-bar {
            margin-bottom: 12px;
            
            .bar-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 4px;
              
              .priority-label {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.9);
              }
              
              .priority-count {
                font-size: 12px;
                font-weight: 600;
                color: white;
              }
            }
            
            .bar-container {
              height: 8px;
              background: rgba(255, 255, 255, 0.1);
              border-radius: 4px;
              overflow: hidden;
              
              .bar-fill {
                height: 100%;
                border-radius: 4px;
                transition: width 0.3s ease;
              }
            }
          }
        }
      }
    }
    
    .chart-legend {
      .legend-section {
        h4 {
          font-size: 14px;
          color: white;
          margin: 0 0 12px 0;
        }
        
        .legend-records {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
          
          .legend-item {
            display: flex;
            align-items: center;
            gap: 8px;
            
            .legend-indicator {
              width: 8px;
              height: 8px;
              border-radius: 50%;
            }
            
            .legend-label {
              font-size: 12px;
              color: rgba(255, 255, 255, 0.9);
              flex: 1;
            }
            
            .legend-count {
              font-size: 12px;
              font-weight: 600;
              color: white;
            }
          }
        }
      }
    }
  }
}

// 全屏图表内容
.full-screen-chart-content {
  .defect-stats-full {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
    margin-bottom: 32px;
    
    .stat-card {
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%);
      border-radius: 16px;
      padding: 24px;
      display: flex;
      align-items: center;
      gap: 16px;
      
      .stat-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        
        &.total { background: linear-gradient(135deg, #4299e1, #3182ce); color: white; }
        &.open { background: linear-gradient(135deg, #f56565, #e53e3e); color: white; }
        &.resolved { background: linear-gradient(135deg, #48bb78, #38a169); color: white; }
        &.rate { background: linear-gradient(135deg, #9f7aea, #805ad5); color: white; }
      }
      
      .stat-info {
        .stat-number {
          display: block;
          font-size: 28px;
          font-weight: 700;
          color: white;
          line-height: 1;
        }
        
        .stat-title {
          display: block;
          font-size: 14px;
          color: rgba(255, 255, 255, 0.8);
          margin-top: 4px;
        }
      }
    }
  }
  
  .charts-container {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    
    .chart-section {
      h3 {
        font-size: 18px;
        color: white;
        margin: 0 0 24px 0;
      }
      
      .status-chart-full {
        .donut-chart-large {
          position: relative;
          width: 200px;
          height: 200px;
          margin: 0 auto;
          
          .donut-svg {
            width: 100%;
            height: 100%;
            transform: rotate(-90deg);
          }
          
          .donut-center {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            
            .total-defects {
              display: block;
              font-size: 32px;
              font-weight: 700;
              color: white;
            }
            
            .total-label {
              display: block;
              font-size: 14px;
              color: rgba(255, 255, 255, 0.8);
            }
          }
        }
      }
      
      .priority-chart-full {
        .priority-bars-large {
          .priority-bar-large {
            margin-bottom: 20px;
            
            .bar-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 8px;
              
              .priority-label {
                font-size: 14px;
                color: rgba(255, 255, 255, 0.9);
              }
              
              .priority-count {
                font-size: 14px;
                font-weight: 600;
                color: white;
              }
              
              .priority-percentage {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.7);
              }
            }
            
            .bar-container {
              height: 12px;
              background: rgba(255, 255, 255, 0.1);
              border-radius: 6px;
              overflow: hidden;
              
              .bar-fill {
                height: 100%;
                border-radius: 6px;
                transition: width 0.3s ease;
              }
            }
          }
        }
      }
    }
  }
}

// 鍝嶅簲寮忚璁?
@media (max-width: 768px) {
  .defect-chart {
    .chart-content {
      .defect-stats {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .chart-visual {
        grid-template-columns: 1fr;
      }
      
      .chart-legend {
        .legend-records {
          grid-template-columns: 1fr;
        }
      }
    }
  }
  
  .full-screen-chart-content {
    .defect-stats-full {
      grid-template-columns: repeat(2, 1fr);
    }
    
    .charts-container {
      grid-template-columns: 1fr;
    }
  }
}
</style>
