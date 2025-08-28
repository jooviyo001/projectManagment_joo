import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import MainLayout from '../layout/MainLayout.vue';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login.vue'),
    meta: { requiresAuth: false, title: '用户登录' }
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('../views/About.vue'),
    meta: { requiresAuth: false, title: '关于系统' }
  },
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', redirect: { name: 'Dashboard' } },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { requiresAuth: false, title: '仪表盘', guestAccess: true }
      },
      {
        path: 'projects',
        name: 'Projects',
        component: () => import('../views/Projects.vue'),
        meta: { requiresAuth: true, title: '项目管理' }
      },
      {
        path: 'project/:id',
        name: 'ProjectDetail',
        component: () => import('../components/projects/ProjectDetail.vue'),
        meta: { requiresAuth: true, title: '项目详情' }
      },
      {
        path: 'tasks',
        name: 'Tasks',
        component: () => import('../views/Tasks.vue'),
        meta: { requiresAuth: true, title: '任务管理' }
      },
      {
        path: 'task-board',
        name: 'TaskBoard',
        component: () => import('../views/TaskBoard.vue'),
        meta: { requiresAuth: true, title: '个人任务' }
      },
      {
        path: 'task/create',
        name: 'TaskCreate',
        component: () => import('../views/TaskManagementPage.vue'),
        meta: { requiresAuth: true, title: '新建任务' }
      },
      {
        path: 'task/:id',
        name: 'TaskDetail',
        component: () => import('../views/TaskManagementPage.vue'),
        meta: { requiresAuth: true, title: '任务详情' }
      },
      {
        path: 'defects',
        name: 'DefectList',
        component: () => import('../views/DefectList.vue'),
        meta: { requiresAuth: true, title: '缺陷管理' }
      },


      {
        path: 'personal-defects',
        name: 'PersonalDefects',
        component: () => import('../views/PersonalDefectDashboard.vue'),
        meta: { requiresAuth: true, title: '个人缺陷' }
      },
      {
        path: 'documents',
        name: 'Documents',
        component: () => import('../views/Documents.vue'),
        meta: { requiresAuth: true, title: '文档管理' }
      },
      {
        path: 'document/:id',
        name: 'DocumentDetail',
        component: () => import('../views/DocumentDetail.vue'),
        meta: { requiresAuth: true, title: '文档详情' }
      },
      {
        path: 'documents/:id/edit',
        name: 'DocumentEditor',
        component: () => import('../views/DocumentEditor.vue'),
        meta: { requiresAuth: true, title: '编辑文档' }
      },
      {
        path: 'documents/trash',
        name: 'DocumentTrash',
        component: () => import('../views/DocumentTrash.vue'),
        meta: { requiresAuth: true, title: '回收站' }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('../views/Users.vue'),
        meta: { requiresAuth: true, title: '用户管理' }
      },
      {
        path: 'organization',
        name: 'Organization',
        component: () => import('../views/Organization.vue'),
        meta: { requiresAuth: true, title: '组织管理' }
      },
      {
        path: 'positions',
        name: 'Positions',
        component: () => import('../views/Positions.vue'),
        meta: { requiresAuth: true, title: '职位管理' }
      },
      {
        path: 'roles',
        name: 'Roles',
        component: () => import('../views/OptimizedRoleManagement.vue'),
        meta: { 
          requiresAuth: true, 
          title: '角色管理',
          requiresAdmin: true,
          description: '管理系统角色和权限分配'
        }
      },
      {
        path: 'permissions',
        name: 'Permissions',
        component: () => import('../views/PermissionManagement.vue'),
        meta: { 
          requiresAuth: true, 
          title: '权限管理',
          requiresAdmin: true,
          description: '管理系统权限和权限配置'
        }
      },

      {
        path: 'profile',
        name: 'Profile',
        component: () => import('../views/Profile.vue'),
        meta: { requiresAuth: true, title: '个人资料' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('../views/Settings.vue'),
        meta: { requiresAuth: true, title: '系统设置' }
      },

      {
        path: 'user-debug',
        name: 'UserDebug',
        component: () => import('../views/UserDebug.vue'),
        meta: { 
          requiresAuth: true, 
          title: '用户调试',
          requiresAdmin: true,
          description: '仅限管理员访问的调试工具'
        }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
});

// 全局前置守卫
router.beforeEach((to, from, next) => {
  // 设置页面标题
  if (to.meta.title) {
    document.title = `${to.meta.title} - 项目管理系统`;
  }
  
  // 所有情况正常导航，认证检查由authService处理
  next();
});

export default router;