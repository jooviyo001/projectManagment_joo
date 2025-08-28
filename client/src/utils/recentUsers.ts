import type { User as UserType } from '@/types';

const RECENT_MANAGERS_KEY = 'recentManagers';
const RECENT_MEMBERS_KEY = 'recentMembers';
const MAX_RECENT_USERS = 5;

function getRecentUserIds(key: string): number[] {
  const ids = localStorage.getItem(key);
  return ids ? JSON.parse(ids) : [];
}

function setRecentUserIds(key: string, ids: number[]) {
  localStorage.setItem(key, JSON.stringify(ids));
}

function addRecentUserId(key: string, userId: number) {
  let ids = getRecentUserIds(key);
  ids = ids.filter(id => id !== userId); // Remove if already exists
  ids.unshift(userId); // Add to the beginning
  if (ids.length > MAX_RECENT_USERS) {
    ids = ids.slice(0, MAX_RECENT_USERS);
  }
  setRecentUserIds(key, ids);
}

export function getRecentManagers(allUsers: UserType[]): UserType[] {
  const recentIds = getRecentUserIds(RECENT_MANAGERS_KEY);
  return recentIds
    .map(id => allUsers.find(user => Number(user.id) === id))
    .filter((user): user is UserType => user !== undefined);
}

export function getRecentMembers(allUsers: UserType[]): UserType[] {
  const recentIds = getRecentUserIds(RECENT_MEMBERS_KEY);
  return recentIds
    .map(id => allUsers.find(user => Number(user.id) === id))
    .filter((user): user is UserType => user !== undefined);
}

export function addRecentManager(managerId: number) {
  addRecentUserId(RECENT_MANAGERS_KEY, managerId);
}

export function addRecentMembers(memberIds: number[]) {
  memberIds.forEach(id => addRecentUserId(RECENT_MEMBERS_KEY, id));
}

export function filterRecentUsers(allUsers: UserType[]): { recentManagers: UserType[]; recentMembers: UserType[] } {
  return {
    recentManagers: getRecentManagers(allUsers),
    recentMembers: getRecentMembers(allUsers),
  };
}