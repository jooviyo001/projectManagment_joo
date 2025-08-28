// 头像工具类
export interface AvatarItem {
  name: string;
  value: string;
  url: string;
}

// 系统默认头像列表
export const getSystemAvatars = (): AvatarItem[] => {
  return [
    {
      name: '头像 1',
      value: 'avatar01.jpeg',
      url: new URL('../assets/avatar01.jpeg', import.meta.url).href
    },
    {
      name: '头像 2',
      value: 'avatar02.jpeg',
      url: new URL('../assets/avatar02.jpeg', import.meta.url).href
    },
    {
      name: '头像 3',
      value: 'avatar03.jpeg',
      url: new URL('../assets/avatar03.jpeg', import.meta.url).href
    },
    {
      name: '头像 4',
      value: 'avatar04.jpeg',
      url: new URL('../assets/avatar04.jpeg', import.meta.url).href
    },
    {
      name: '头像 5',
      value: 'avatar05.jpeg',
      url: new URL('../assets/avatar05.jpeg', import.meta.url).href
    },
    {
      name: '头像 6',
      value: 'avatar06.jpeg',
      url: new URL('../assets/avatar06.jpeg', import.meta.url).href
    },
    {
      name: '头像 7',
      value: 'avatar07.jpeg',
      url: new URL('../assets/avatar07.jpeg', import.meta.url).href
    },
    {
      name: '头像 8',
      value: 'avatar08.jpeg',
      url: new URL('../assets/avatar08.jpeg', import.meta.url).href
    },
    {
      name: '头像 9',
      value: 'avatar09.jpeg',
      url: new URL('../assets/avatar09.jpeg', import.meta.url).href
    },
    {
      name: '头像 10',
      value: 'avatar10.svg',
      url: new URL('../assets/avatar10.svg', import.meta.url).href
    },
    {
      name: '头像 11',
      value: 'avatar11.svg',
      url: new URL('../assets/avatar11.svg', import.meta.url).href
    },
    {
      name: '头像 12',
      value: 'avatar12.svg',
      url: new URL('../assets/avatar12.svg', import.meta.url).href
    },
    {
      name: '头像 13',
      value: 'avatar13.svg',
      url: new URL('../assets/avatar13.svg', import.meta.url).href
    },
    {
      name: '头像 14',
      value: 'avatar14.svg',
      url: new URL('../assets/avatar14.svg', import.meta.url).href
    },
    {
      name: '头像 15',
      value: 'avatar15.svg',
      url: new URL('../assets/avatar15.svg', import.meta.url).href
    },
    {
      name: '头像 16',
      value: 'avatar16.svg',
      url: new URL('../assets/avatar16.svg', import.meta.url).href
    },
    {
      name: '头像 17',
      value: 'avatar17.svg',
      url: new URL('../assets/avatar17.svg', import.meta.url).href
    },
    {
      name: '头像 18',
      value: 'avatar18.svg',
      url: new URL('../assets/avatar18.svg', import.meta.url).href
    },
    {
      name: '头像 19',
      value: 'avatar19.svg',
      url: new URL('../assets/avatar19.svg', import.meta.url).href
    },
    {
      name: '头像 20',
      value: 'avatar20.svg',
      url: new URL('../assets/avatar20.svg', import.meta.url).href
    }
  ];
};

// 根据头像值获取头像URL
export const getAvatarUrl = (avatarValue: string, fullName?: string): string => {
  const systemAvatars = getSystemAvatars();
  const avatar = systemAvatars.find(item => item.value === avatarValue);
  
  // 如果是初始头像且有姓名，生成首字母头像
  if (avatarValue === 'initial_avatar' && fullName) {
    const initial = fullName.charAt(0).toUpperCase();
    return `https://api.dicebear.com/7.x/initials/svg?seed=${initial}&backgroundColor=random`;
  }
  
  // 返回匹配的头像URL，如果没找到则返回第一个头像
  return avatar ? avatar.url : systemAvatars[0].url;
};

// 根据头像值获取头像信息
export const getAvatarInfo = (avatarValue: string): AvatarItem | null => {
  const systemAvatars = getSystemAvatars();
  return systemAvatars.find(item => item.value === avatarValue) || null;
};

// 获取默认头像值
export const getDefaultAvatarValue = (): string => {
  return 'avatar01.jpeg';
};

// 检查头像值是否有效
export const isValidAvatarValue = (avatarValue: string): boolean => {
  if (avatarValue === 'initial_avatar') {
    return true;
  }
  const systemAvatars = getSystemAvatars();
  return systemAvatars.some(item => item.value === avatarValue);
};