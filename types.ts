export enum Tone {
  NORMAL = 'Bình thường',
  PROFESSIONAL = 'Chuyên nghiệp',
  HUMOROUS = 'Hài hước',
  FRIENDLY = 'Thân thiện',
  TECHNICAL = 'Kỹ thuật',
}

export enum PostStatus {
  DRAFT = 'Draft',
  QUEUED = 'Queued',
  PUBLISHING = 'Publishing',
  PUBLISHED = 'Published',
  FAILED = 'Failed',
}

export interface ProxyConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  protocol: 'http' | 'socks5';
}

export interface Account {
  id: string;
  name: string;
  avatar?: string;
  storageState: string; // JSON string of cookies/localstorage
  proxy?: ProxyConfig;
  status: 'Active' | 'Inactive' | 'Banned';
}

export interface Post {
  id: string;
  content: string;
  originalSource?: string; // URL if crawled
  hash: string; // SHA1 for duplicate check
  status: PostStatus;
  scheduledTime?: Date;
  accountId?: string; // Assigned account, if null, round-robin
  retryCount: number;
  lastError?: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface AppConfig {
  minDelay: number; // Seconds
  maxDelay: number; // Seconds
  maxRetries: number;
  antiSpamTyping: boolean;
}