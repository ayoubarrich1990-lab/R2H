/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  getSupabaseStatus, 
  loadUserDataFromSupabase, 
  saveUserDataToSupabase, 
  initializeDbSchema,
  getSupabaseClient
} from './lib/supabase';

import { Stand, Contact, Transaction, Campaign, Task } from './src/types';

/**
 * 1. Bridge schema initialization test
 */
export async function initializeDatabaseSchema(): Promise<boolean> {
  const result = await initializeDbSchema();
  
  // Initialization test on app startup
  if (result) {
    console.log('[Startup Test] Supabase PG database initialisation check: SUCCESS.');
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('stands').select('*').limit(1);
        if (error) {
          console.error('[Startup Test] Supabase CRUD read validation failed details:', error);
        } else {
          console.log('[Startup Test] Supabase CRUD read validation check: SUCCESS.');
        }
      } catch (err) {
        console.error('[Startup Test] Supabase test exception:', err);
      }
    }
  } else {
    console.warn('[Startup Test] Supabase database initialisation check: FAILED/OFFLINE.');
  }
  return result;
}

/**
 * 2. Bridge load operation
 */
export async function loadUserDataFromDatabase() {
  return loadUserDataFromSupabase();
}

/**
 * 3. Bridge save operation
 */
export async function saveUserDataToDatabase(data: {
  stands: Stand[];
  contacts: Contact[];
  transactions: Transaction[];
  campaigns: Campaign[];
  tasks: Task[];
}) {
  return saveUserDataToSupabase(data);
}

/**
 * 4. Bridge status check
 */
export function getDatabaseStatus() {
  return getSupabaseStatus();
}
