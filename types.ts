
export interface Tool {
  id: string;
  name: string;
  nameMy: string;
  description: string;
  descriptionMy: string;
  icon: string;
  jewelClass: string;
  pro?: boolean;
}

export interface ToolConfig {
  id: string;
  name: string;
  nameMy: string;
  description: string;
  descriptionMy: string;
  howToUseMy?: string;
  proTipsMy?: string;
}

export enum ViewType {
  HOME = 'home',
  TRANSCRIPTION = 'transcription',
  STORY = 'story',
  THUMBNAIL = 'thumbnail',
  TRANSLATE = 'translate',
  AI_VOICE = 'ai_voice',
  SUB_GEN = 'sub_gen',
  SRT_SUB = 'srt_sub',
  NOVEL_TRANS = 'novel_trans',
  CREATOR = 'creator',
  DOWNLOADER = 'downloader',
  VIDEO_RECAP = 'video_recap',
  PLANS = 'plans',
  HOW_TO_USE = 'how_to_use',
  ABOUT_US = 'about_us',
  TERMS_OF_SERVICE = 'terms_of_service',
  PRIVACY_POLICY = 'privacy_policy',
  ADMIN = 'admin',
  LOGIN = 'login'
}

export interface User {
  id: string;
  name: string;
  role: 'ADMIN' | 'USER' | 'MEMBER' | 'MEMBER_PLUS';
  credits: number;
  dailyUsage: Record<string, number>;
  lastLogin: number;
  devices: string[];
  isBlocked: boolean;
  joinedAt: number;
  password?: string;
  ph?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  toolId: string;
  timestamp: number;
  details: string;
}
