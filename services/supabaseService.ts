
import { createClient } from '@supabase/supabase-js';
import { User, ActivityLog, ToolConfig } from '../types';

const SUPABASE_URL = 'https://bdrudfbuhzaisaglnpwb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9UglW377tZZXxlZJMjo9pw_nuVZXRNs';
const SETTINGS_KEY = 'id_report_v8_final_settings';
const DELETED_IDS_KEY = 'tm_deleted_ids_v8';
// Fix: Added constants for tool and plan configurations to persist settings
const TOOL_CONFIG_KEY = 'tm_tool_configs_v9';
const PLAN_CONFIG_KEY = 'tm_plan_configs_v3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Fix: Added TopUpPackage interface for credit top-up package definition
export interface TopUpPackage {
  credits: number;
  rate: string;
  price: string;
  priceColor: string;
}

// Fix: Added PlanSettings interface for dynamic plan and payment configuration
export interface PlanSettings {
  id: string;
  // Header
  headerTitle: string; headerTitleColor: string; headerTitleSize: number;
  headerSub: string; headerSubColor: string; headerSubSize: number;
  headerBg: string;
  
  // Premium+ Card
  pPlusTitle: string; pPlusTitleColor: string; pPlusTitleSize: number;
  pPlusPrice: string; pPlusPriceColor: string; pPlusPriceSize: number;
  pPlusAppApi: string; pPlusOwnApi: string;
  pPlusFeatures: string; pPlusTextColor: string; pPlusTextSize: number;
  
  // Premium Card
  pTitle: string; pTitleColor: string; pTitleSize: number;
  pPrice: string; pPriceColor: string; pPriceSize: number;
  pAppApi: string; pOwnApi: string;
  pFeatures: string; pTextColor: string; pTextSize: number;
  
  // Top Up Section
  topUpTitle: string; topUpTitleColor: string;
  topUpPackages: TopUpPackage[];
  
  // Recommendation
  recTitle: string; recTitleColor: string; recTitleSize: number;
  recText: string; recTextColor: string; recTextSize: number;
  recBg: string;

  // Rules
  rulesTitle: string; rulesTitleColor: string; rulesTitleSize: number;
  rulesText: string; rulesTextColor: string; rulesTextSize: number;

  // Payment Details
  kpayNumber: string; kpayName: string;
  waveNumber: string; waveName: string;
  thaiBankName: string; thaiBankAcc: string; thaiBankHolder: string;
  messengerLink: string;
  messengerLink2: string;
}

export const db = {
  _getDeletedIds(): string[] {
    try {
      const raw = localStorage.getItem(DELETED_IDS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  },

  _addDeletedId(id: string) {
    const ids = this._getDeletedIds();
    if (!ids.includes(id)) {
      localStorage.setItem(DELETED_IDS_KEY, JSON.stringify([...ids, id]));
    }
  },

  _removeDeletedId(id: string) {
    const ids = this._getDeletedIds();
    localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(ids.filter(i => i !== id)));
  },

  _saveLocal(users: User[]) {
    try {
      const deletedIds = this._getDeletedIds();
      const validUsers = users.filter(u => u && u.id && !deletedIds.includes(u.id));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ users: validUsers }));
    } catch (e) {
      console.error("Local Save Error:", e);
    }
  },

  getLocalUsers(): User[] {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      const list = parsed.users || (Array.isArray(parsed) ? parsed : []);
      const deletedIds = this._getDeletedIds();
      return Array.isArray(list) ? list.filter((u: any) => u && u.id && !deletedIds.includes(u.id)) : [];
    } catch (e) { 
      return []; 
    }
  },

  async getUsers(): Promise<User[]> {
    const localUsers = this.getLocalUsers();
    
    try {
      const { data: cloudUsers, error } = await supabase
        .from('users')
        .select('*')
        .order('joinedAt', { ascending: false });
      
      if (error || !cloudUsers) return localUsers;

      const deletedIds = this._getDeletedIds();
      const mergedMap = new Map<string, User>();
      
      localUsers.forEach(u => { if(u.id && !deletedIds.includes(u.id)) mergedMap.set(u.id, u); });
      
      cloudUsers.forEach(u => { 
        if(u.id && !deletedIds.includes(u.id)) {
          if (!mergedMap.has(u.id)) {
             mergedMap.set(u.id, u);
          }
        }
      });

      const finalUsers = Array.from(mergedMap.values());
      this._saveLocal(finalUsers);
      return finalUsers;
    } catch (e) {
      return localUsers;
    }
  },

  async getUserById(id: string): Promise<User | null> {
    const deletedIds = this._getDeletedIds();
    if (deletedIds.includes(id)) return null;

    const local = this.getLocalUsers().find(u => u.id === id);
    
    try {
      const { data, error } = await supabase.from('users').select('*').eq('id', id).maybeSingle();
      if (!error && data && !deletedIds.includes(data.id)) {
        this.upsertUser(data); 
        return data;
      }
      return local || null;
    } catch (e) {
      return local || null;
    }
  },

  async upsertUser(user: User) {
    if (!user || !user.id) return;
    
    this._removeDeletedId(user.id);
    
    const localUsers = this.getLocalUsers();
    const updated = [user, ...localUsers.filter(u => u.id !== user.id)];
    this._saveLocal(updated); 

    try {
      await supabase.from('users').upsert(user, { onConflict: 'id' });
    } catch (e) {
      console.warn("Cloud sync pending...", e);
    }
  },

  async deleteUser(id: string) {
    if (!id) return { success: false };
    
    // 1. Immediate local persistence via blacklist
    this._addDeletedId(id);

    // 2. Synchronous local storage update
    const localUsers = this.getLocalUsers();
    const updated = localUsers.filter(u => u.id !== id);
    this._saveLocal(updated);

    // 3. Robust background cloud deletion
    try {
      // CLEAR LOGS FIRST to avoid Foreign Key errors
      await supabase.from('logs').delete().eq('userId', id);

      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', id);
        
      if (error) {
        console.error("Supabase Cloud Delete Error:", error.message);
        return { success: false, error: error.message };
      }
    } catch (e: any) {
      console.error("Unexpected Cloud Delete Exception:", e);
      return { success: false, error: e.message };
    }
    
    return { success: true };
  },

  async getLogs(): Promise<ActivityLog[]> {
    try {
      const { data } = await supabase.from('logs').select('*').order('timestamp', { ascending: false }).limit(200);
      return data || [];
    } catch (e) { return []; }
  },

  async addLog(log: ActivityLog) {
    try {
      await supabase.from('logs').insert(log);
    } catch (e) {}
  },

  async getAdminSettings(): Promise<User | null> {
    try {
      const { data } = await supabase.from('users').select('*').eq('role', 'ADMIN').limit(1).maybeSingle();
      return data;
    } catch (e) { return null; }
  },
  
  saveMigratedUsers(users: User[]) {
      this._saveLocal(users);
  },

  // Fix: Added missing getToolConfigs method to fetch tool customizations
  async getToolConfigs(): Promise<ToolConfig[]> {
    try {
      const local = localStorage.getItem(TOOL_CONFIG_KEY);
      const localConfigs = local ? JSON.parse(local) : [];
      const { data, error } = await supabase.from('tool_configs').select('*');
      if (!error && data) {
        localStorage.setItem(TOOL_CONFIG_KEY, JSON.stringify(data));
        return data;
      }
      return localConfigs;
    } catch (e) {
      const local = localStorage.getItem(TOOL_CONFIG_KEY);
      return local ? JSON.parse(local) : [];
    }
  },

  // Fix: Added missing upsertToolConfig method to save tool customizations
  async upsertToolConfig(config: ToolConfig) {
    try {
      const local = await this.getToolConfigs();
      const updated = [config, ...local.filter(c => c.id !== config.id)];
      localStorage.setItem(TOOL_CONFIG_KEY, JSON.stringify(updated));
      await supabase.from('tool_configs').upsert(config, { onConflict: 'id' });
    } catch (e) {
      console.error("Tool config save error:", e);
    }
  },

  // Fix: Added missing getPlanSettings method to fetch dynamic pricing/payment details
  async getPlanSettings(): Promise<PlanSettings | null> {
    try {
      const { data, error } = await supabase.from('app_settings').select('value').eq('id', 'plan_v3').maybeSingle();
      if (!error && data) return data.value as PlanSettings;
      const local = localStorage.getItem(PLAN_CONFIG_KEY);
      return local ? JSON.parse(local) : null;
    } catch (e) {
      const local = localStorage.getItem(PLAN_CONFIG_KEY);
      return local ? JSON.parse(local) : null;
    }
  },

  // Fix: Added missing upsertPlanSettings method to update dynamic pricing/payment details
  async upsertPlanSettings(settings: PlanSettings) {
    try {
      localStorage.setItem(PLAN_CONFIG_KEY, JSON.stringify(settings));
      await supabase.from('app_settings').upsert({ id: 'plan_v3', value: settings }, { onConflict: 'id' });
    } catch (e) {
      console.error("Plan settings save error:", e);
    }
  }
};
