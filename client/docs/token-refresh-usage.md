# 刷新登录令牌接口使用指南

## 概述

本项目已经集成了自动令牌刷新功能，使用后端的 `/auth/refresh-token` 接口来刷新过期的登录令牌。

## 功能特性

### 1. 自动令牌刷新
- 当 API 请求返回 401 未授权错误时，系统会自动尝试刷新令牌
- 刷新成功后，会重新发送原始请求
- 刷新失败时，会清除本地令牌并跳转到登录页

### 2. 请求队列管理
- 在令牌刷新期间，所有新的请求会被加入队列
- 刷新完成后，队列中的请求会使用新令牌重新发送
- 避免了多个并发请求同时触发令牌刷新的问题

### 3. 定时自动刷新
- 系统会在令牌过期前 5 分钟自动刷新令牌
- 确保用户在正常使用过程中不会遇到令牌过期问题

## 使用方式

### 1. 自动使用（推荐）

系统已经在 HTTP 拦截器中集成了自动令牌刷新功能，无需手动调用：

```typescript
// 正常发送 API 请求，系统会自动处理令牌刷新
import { http } from '@/utils/http';

// 如果令牌过期，系统会自动刷新并重新发送请求
const response = await http.get('/api/some-endpoint');
```

### 2. 手动刷新令牌

如果需要手动刷新令牌，可以使用以下方式：

```typescript
import { tokenManager } from '@/utils/tokenManager';
import { authApi } from '@/api/auth';

// 方式1：使用 TokenManager
try {
  const newToken = await tokenManager.refreshToken();
  console.log('令牌刷新成功:', newToken);
} catch (error) {
  console.error('令牌刷新失败:', error);
}

// 方式2：使用 Auth API
try {
  const response = await authApi.refreshToken();
  const newToken = response.data.token;
  console.log('令牌刷新成功:', newToken);
} catch (error) {
  console.error('令牌刷新失败:', error);
}
```

### 3. 检查令牌状态

```typescript
import { tokenManager } from '@/utils/tokenManager';

// 检查是否有令牌
if (tokenManager.hasToken()) {
  console.log('当前令牌:', tokenManager.getToken());
} else {
  console.log('没有令牌，需要登录');
}

// 获取刷新令牌
const refreshToken = tokenManager.getRefreshToken();
if (refreshToken) {
  console.log('刷新令牌存在');
}
```

## 配置说明

### 环境变量

确保在 `.env` 文件中配置了正确的 API 基础 URL：

```env
VUE_APP_API_URL=http://localhost:8000/api
```

### 令牌存储

令牌信息存储在浏览器的 localStorage 中：
- `token`: 访问令牌
- `refresh_token`: 刷新令牌

### 自动刷新配置

系统会在令牌过期前 5 分钟自动刷新，这个时间可以在 `tokenManager.ts` 中调整：

```typescript
// 在token过期前5分钟自动刷新
const refreshTime = Math.max((expiresIn - 300) * 1000, 60000);
```

## 错误处理

### 常见错误情况

1. **刷新令牌过期**
   - 系统会自动清除本地令牌
   - 显示"登录已过期，请重新登录"提示
   - 自动跳转到登录页

2. **网络错误**
   - 显示相应的网络错误提示
   - 不会清除本地令牌
   - 用户可以重试操作

3. **服务器错误**
   - 显示服务器错误提示
   - 根据具体错误码进行相应处理

### 错误监听

可以通过监听相关事件来处理令牌刷新错误：

```typescript
// 监听令牌过期事件
window.addEventListener('token-expired', () => {
  console.log('令牌已过期，即将跳转到登录页');
});
```

## 测试功能

项目中提供了一个测试页面 `/token-test`，可以用来测试令牌刷新功能：

1. 访问 `http://localhost:8080/token-test`
2. 点击"手动刷新Token"按钮测试手动刷新
3. 点击"测试API调用"按钮测试自动刷新
4. 点击"清除Token"按钮测试令牌过期处理

## 最佳实践

1. **不要手动管理令牌**：让系统自动处理令牌刷新
2. **合理设置令牌过期时间**：建议访问令牌过期时间不超过 1 小时
3. **监控令牌刷新日志**：关注控制台中的令牌刷新日志
4. **处理网络异常**：确保在网络不稳定时有合适的重试机制

## 安全注意事项

1. **HTTPS 传输**：生产环境中务必使用 HTTPS
2. **令牌存储**：考虑使用更安全的存储方式（如 httpOnly cookie）
3. **刷新令牌轮换**：建议后端实现刷新令牌轮换机制
4. **日志安全**：避免在日志中输出完整的令牌信息

## 故障排除

### 常见问题

1. **令牌刷新失败**
   - 检查后端 `/auth/refresh-token` 接口是否正常
   - 确认环境变量 `VUE_APP_API_URL` 配置正确
   - 查看浏览器控制台的错误信息

2. **自动刷新不工作**
   - 检查令牌是否包含 `expires_in` 字段
   - 确认 `tokenManager.setToken()` 被正确调用
   - 查看控制台中的自动刷新日志

3. **循环刷新问题**
   - 检查后端接口返回的令牌格式
   - 确认刷新接口不会返回 401 错误
   - 查看网络请求的详细信息

### 调试技巧

1. 打开浏览器开发者工具的 Network 标签页
2. 观察 `/auth/refresh-token` 请求的详细信息
3. 查看控制台中的令牌刷新日志
4. 使用 `/token-test` 页面进行功能测试