/**
 * 响应式设计和移动端适配工具类
 */

// 断点定义
export const BREAKPOINTS = {
  xs: 480,
  sm: 768,
  md: 1024,
  lg: 1200,
  xl: 1440,
  xxl: 1920
} as const;

// 设备类型
export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type BreakpointKey = keyof typeof BREAKPOINTS;

/**
 * 获取当前屏幕宽度
 */
export function getScreenWidth(): number {
  return window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;
}

/**
 * 获取当前屏幕高度
 */
export function getScreenHeight(): number {
  return window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight;
}

/**
 * 判断是否为移动设备
 */
export function isMobile(): boolean {
  return getScreenWidth() < BREAKPOINTS.sm;
}

/**
 * 判断是否为平板设备
 */
export function isTablet(): boolean {
  const width = getScreenWidth();
  return width >= BREAKPOINTS.sm && width < BREAKPOINTS.lg;
}

/**
 * 判断是否为桌面设备
 */
export function isDesktop(): boolean {
  return getScreenWidth() >= BREAKPOINTS.lg;
}

/**
 * 获取当前设备类型
 */
export function getDeviceType(): DeviceType {
  if (isMobile()) return 'mobile';
  if (isTablet()) return 'tablet';
  return 'desktop';
}

/**
 * 判断是否匹配指定断点
 */
export function matchBreakpoint(breakpoint: BreakpointKey, type: 'min' | 'max' = 'min'): boolean {
  const width = getScreenWidth();
  const breakpointValue = BREAKPOINTS[breakpoint];
  
  return type === 'min' ? width >= breakpointValue : width < breakpointValue;
}

/**
 * 判断是否为触摸设备
 */
export function isTouchDevice(): boolean {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

/**
 * 判断是否为iOS设备
 */
export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

/**
 * 判断是否为Android设备
 */
export function isAndroid(): boolean {
  return /Android/.test(navigator.userAgent);
}

/**
 * 判断是否为Safari浏览器
 */
export function isSafari(): boolean {
  return /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
}

/**
 * 判断是否为Chrome浏览器
 */
export function isChrome(): boolean {
  return /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
}

/**
 * 判断是否为Firefox浏览器
 */
export function isFirefox(): boolean {
  return /Firefox/.test(navigator.userAgent);
}

/**
 * 判断是否为Edge浏览器
 */
export function isEdge(): boolean {
  return /Edg/.test(navigator.userAgent);
}

/**
 * 获取浏览器信息
 */
export function getBrowserInfo() {
  return {
    isIOS: isIOS(),
    isAndroid: isAndroid(),
    isSafari: isSafari(),
    isChrome: isChrome(),
    isFirefox: isFirefox(),
    isEdge: isEdge(),
    isTouchDevice: isTouchDevice(),
    userAgent: navigator.userAgent
  };
}

/**
 * 获取设备像素比
 */
export function getDevicePixelRatio(): number {
  return window.devicePixelRatio || 1;
}

/**
 * 判断是否为高分辨率屏幕
 */
export function isHighDPI(): boolean {
  return getDevicePixelRatio() > 1;
}

/**
 * 获取视口信息
 */
export function getViewportInfo() {
  return {
    width: getScreenWidth(),
    height: getScreenHeight(),
    deviceType: getDeviceType(),
    isMobile: isMobile(),
    isTablet: isTablet(),
    isDesktop: isDesktop(),
    devicePixelRatio: getDevicePixelRatio(),
    isHighDPI: isHighDPI()
  };
}

/**
 * 响应式监听器类
 */
export class ResponsiveListener {
  private listeners: Array<(info: ReturnType<typeof getViewportInfo>) => void> = [];
  private resizeHandler: () => void;
  
  constructor() {
    this.resizeHandler = this.throttle(() => {
      const info = getViewportInfo();
      this.listeners.forEach(listener => listener(info));
    }, 100);
  }
  
  /**
   * 添加监听器
   */
  addListener(callback: (info: ReturnType<typeof getViewportInfo>) => void): void {
    this.listeners.push(callback);
    
    // 如果是第一个监听器，开始监听
    if (this.listeners.length === 1) {
      window.addEventListener('resize', this.resizeHandler);
      window.addEventListener('orientationchange', this.resizeHandler);
    }
  }
  
  /**
   * 移除监听器
   */
  removeListener(callback: (info: ReturnType<typeof getViewportInfo>) => void): void {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
    
    // 如果没有监听器了，停止监听
    if (this.listeners.length === 0) {
      window.removeEventListener('resize', this.resizeHandler);
      window.removeEventListener('orientationchange', this.resizeHandler);
    }
  }
  
  /**
   * 销毁监听器
   */
  destroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('orientationchange', this.resizeHandler);
    this.listeners = [];
  }
  
  /**
   * 节流函数
   */
  private throttle(func: Function, delay: number) {
    let timeoutId: number | null = null;
    let lastExecTime = 0;
    
    return function (this: any, ...args: any[]) {
      const currentTime = Date.now();
      
      if (currentTime - lastExecTime > delay) {
        func.apply(this, args);
        lastExecTime = currentTime;
      } else {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        timeoutId = window.setTimeout(() => {
          func.apply(this, args);
          lastExecTime = Date.now();
        }, delay - (currentTime - lastExecTime));
      }
    };
  }
}

// 全局响应式监听器实例
export const responsiveListener = new ResponsiveListener();

/**
 * 设置根元素字体大小（rem适配）
 */
export function setRootFontSize(): void {
  const width = getScreenWidth();
  let fontSize = 16; // 默认字体大小
  
  if (width <= BREAKPOINTS.xs) {
    fontSize = 14;
  } else if (width <= BREAKPOINTS.sm) {
    fontSize = 15;
  } else if (width <= BREAKPOINTS.md) {
    fontSize = 16;
  } else {
    fontSize = 16;
  }
  
  document.documentElement.style.fontSize = fontSize + 'px';
}

/**
 * 初始化响应式适配
 */
export function initResponsive(): void {
  // 设置初始字体大小
  setRootFontSize();
  
  // 监听窗口大小变化
  responsiveListener.addListener(() => {
    setRootFontSize();
  });
  
  // 处理iOS Safari地址栏高度变化
  if (isIOS() && isSafari()) {
    const setVH = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };
    
    setVH();
    window.addEventListener('resize', setVH);
    window.addEventListener('orientationchange', () => {
      setTimeout(setVH, 100);
    });
  }
  
  // 添加设备类型类名到body
  const deviceType = getDeviceType();
  document.body.classList.add(`device-${deviceType}`);
  
  if (isTouchDevice()) {
    document.body.classList.add('touch-device');
  }
  
  if (isHighDPI()) {
    document.body.classList.add('high-dpi');
  }
}

/**
 * Vue 3 组合式API钩子
 */
export function useResponsive() {
  const { ref, onMounted, onUnmounted } = require('vue');
  
  const viewportInfo = ref(getViewportInfo());
  
  const updateViewportInfo = () => {
    viewportInfo.value = getViewportInfo();
  };
  
  onMounted(() => {
    responsiveListener.addListener(updateViewportInfo);
  });
  
  onUnmounted(() => {
    responsiveListener.removeListener(updateViewportInfo);
  });
  
  return {
    viewportInfo,
    isMobile: () => viewportInfo.value.isMobile,
    isTablet: () => viewportInfo.value.isTablet,
    isDesktop: () => viewportInfo.value.isDesktop,
    deviceType: () => viewportInfo.value.deviceType
  };
}