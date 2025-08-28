/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

// 声明环境变量类型
interface ImportMetaEnv {
  readonly VUE_APP_API_URL: string
  // 可以在这里添加更多环境变量
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// 声明全局类型
declare global {
  interface Window {
    __STORE__?: {
      state: {
        token?: string
      }
      commit: (mutation: string, payload?: any) => void
    }
  }
  
  // 为了兼容Vue CLI，也声明process.env
  namespace NodeJS {
    interface ProcessEnv {
      readonly VUE_APP_API_URL: string
      readonly NODE_ENV: 'development' | 'production' | 'test'
    }
  }
}

declare module '*.svg' {
  const src: string
  export default src
}

declare module '*.png' {
  const src: string
  export default src
}

declare module '*.jpg' {
  const src: string
  export default src
}

declare module '*.jpeg' {
  const src: string
  export default src
}

declare module '*.gif' {
  const src: string
  export default src
}

export {}
