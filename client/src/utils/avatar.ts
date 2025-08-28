/* 统一头像 URL 解析与缓存刷新工具 */
export interface AvatarUserLike {
  avatar?: string;
  avatar_url?: string;
  profile?: {
    avatar?: string;
    updated_at?: string | number;
    avatar_version?: string | number;
  };
  updated_at?: string | number;
  avatar_version?: string | number;
}

export interface ResolveAvatarOptions {
  base?: string;           // API 基地址（可覆盖默认推断）
  bust?: string | number;  // 缓存破坏版本号（一般用用户更新时间/随机数）
}

/* 追加缓存破坏参数，避免浏览器使用旧缓存 */
export function withCacheBust(url: string, bust?: string | number): string {
  if (!url) return url;
  if (!bust) return url;
  const hasQuery = url.includes("?");
  return url + (hasQuery ? "&" : "?") + "v=" + encodeURIComponent(String(bust));
}

/* 推断 API 基地址：优先 Vite 环境变量，其次 Vue CLI 环境变量 */
function resolveApiBase(): string {
  const viteBase = (typeof import.meta !== "undefined" && (import.meta as any)?.env?.VITE_API_BASE_URL) || "";
  const vueCliBase = (typeof process !== "undefined" && (process as any)?.env?.VUE_APP_API_BASE) || "";
  return viteBase || vueCliBase || "";
}

/* 从用户对象中提取头像原始字段，兼容常见命名 */
function pickRawAvatar(u: AvatarUserLike | null | undefined): string {
  if (!u) return "";
  return (
    u.avatar ||
    u.avatar_url ||
    (u.profile && u.profile.avatar) ||
    ""
  );
}

/* 从用户对象中提取适合作为缓存版本的时间戳/版本号 */
function pickBust(u: AvatarUserLike | null | undefined): string | number | undefined {
  if (!u) return undefined;
  return (
    u.avatar_version ||
    (u.profile && u.profile.avatar_version) ||
    u.updated_at ||
    (u.profile && u.profile.updated_at) ||
    undefined
  );
}

/* 解析头像 URL：
   - 支持 http(s) 绝对地址
   - 支持以 / 开头的绝对路径（拼接 base）
   - 支持相对路径（拼接 base）
   - 支持追加 cache-busting 参数
*/
export function resolveAvatarUrl(
  user: AvatarUserLike | null | undefined,
  options?: ResolveAvatarOptions
): string {
  const raw = pickRawAvatar(user);
  if (!raw) return "";
  const base = options?.base ?? resolveApiBase();

  let url = raw;
  if (/^https?:\/\//i.test(raw)) {
    url = raw;
  } else if (base) {
    if (raw.startsWith("/")) {
      url = base.replace(/\/+$/, "") + raw;
    } else {
      url = base.replace(/\/+$/, "") + "/" + raw.replace(/^\/+/, "");
    }
  } // 如果没有 base，则保留原始相对路径，交由同源处理

  const bust = options?.bust ?? pickBust(user);
  return withCacheBust(url, bust);
}