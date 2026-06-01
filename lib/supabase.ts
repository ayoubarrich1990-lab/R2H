/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import pg from 'pg';
import { Stand, Contact, Transaction, Campaign, Task } from '../src/types';
import { 
  initialStands, 
  initialContacts, 
  initialTransactions, 
  initialCampaigns, 
  initialTasks 
} from '../src/initialData';

const { Pool } = pg;

// Prevent certificate verification errors globally for Neon/Supabase PostgreSQL SSL
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Retrieve credentials
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

let supabaseClient: SupabaseClient | null = null;
let pgPool: pg.Pool | null = null;
let schemaInitialized = false;
let dbError: string | null = null;

/**
 * 1. Initialize the Reusable Supabase client with environment credentials
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    dbError = 'SUPABASE_URL or SUPABASE_ANON_KEY is not defined. Please add them in the environment settings.';
    return null;
  }
  
  if (!supabaseClient) {
    try {
      supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        }
      });
      console.log('[Supabase Service] Reusable client created successfully.');
    } catch (err: any) {
      console.error('[Supabase Service] Error creating client:', err);
      dbError = err.message || String(err);
    }
  }
  return supabaseClient;
}

/**
 * Helper to get raw PG Pool for database migrations/schema structure validation
 */
export function getPgPool(): pg.Pool | null {
  if (!databaseUrl) {
    return null;
  }

  if (!pgPool) {
    try {
      pgPool = new Pool({
        connectionString: databaseUrl,
        ssl: {
          rejectUnauthorized: false
        },
        connectionTimeoutMillis: 5000
      });
      console.log('[Supabase Service] raw PostgreSQL connection pool created.');
    } catch (err: any) {
      console.error('[Supabase Service] Error creating PostgreSQL pool:', err);
      dbError = err.message || String(err);
    }
  }
  return pgPool;
}

/**
 * 2. Database/Table schema structure setup (connection test) upon startup
 */
export async function initializeDbSchema(): Promise<boolean> {
  if (schemaInitialized) return true;

  const pool = getPgPool();
  if (!pool) {
    console.warn('[Supabase Service] Connection string (DATABASE_URL) missing - skipping server schema creation.');
    return false;
  }

  try {
    console.log('[Supabase Service] Initializing database schema on PostgreSQL...');

    // 1. Stands table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS stands (
        id VARCHAR(50) PRIMARY KEY,
        site VARCHAR(50) NOT NULL,
        num VARCHAR(50) NOT NULL,
        hall VARCHAR(100) NOT NULL,
        area DOUBLE PRECISION NOT NULL,
        price_per_m2 DOUBLE PRECISION NOT NULL,
        status VARCHAR(50) NOT NULL,
        client_name VARCHAR(255),
        company_name VARCHAR(255),
        category VARCHAR(255),
        notes TEXT
      )
    `);

    // 2. Contacts table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(100) NOT NULL,
        company VARCHAR(255) NOT NULL,
        site VARCHAR(50) NOT NULL,
        role VARCHAR(50) NOT NULL,
        date_added VARCHAR(50) NOT NULL,
        notes TEXT
      )
    `);

    // 3. Transactions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(50) PRIMARY KEY,
        num VARCHAR(50) NOT NULL,
        client_name VARCHAR(255) NOT NULL,
        company_name VARCHAR(255) NOT NULL,
        site VARCHAR(50) NOT NULL,
        type VARCHAR(50) NOT NULL,
        amount DOUBLE PRECISION NOT NULL,
        status VARCHAR(50) NOT NULL,
        date VARCHAR(50) NOT NULL,
        due_date VARCHAR(50) NOT NULL,
        items JSONB NOT NULL,
        notes TEXT
      )
    `);

    // 4. Campaigns table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        site VARCHAR(50) NOT NULL,
        sent_count INTEGER NOT NULL,
        opens INTEGER NOT NULL,
        clicks INTEGER NOT NULL,
        status VARCHAR(50) NOT NULL,
        date VARCHAR(50) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        content TEXT NOT NULL
      )
    `);

    // 5. Tasks table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        site VARCHAR(50) NOT NULL,
        due_date VARCHAR(50) NOT NULL,
        priority VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL
      )
    `);

    schemaInitialized = true;
    console.log('[Supabase Service] Database schema validated successfully.');

    // Seed tables if empty
    await seedTablesIfEmpty();
    return true;
  } catch (err: any) {
    console.error('[Supabase Service] Database schema execution failed:', err);
    dbError = err.message || String(err);
    return false;
  }
}

/**
 * Seeds static baseline datasets when tables are freshly created/empty
 */
async function seedTablesIfEmpty() {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    // 1. Stands
    const { count: standCount, error: sErr } = await supabase
      .from('stands')
      .select('*', { count: 'exact', head: true });

    if (!sErr && standCount === 0) {
      console.log('[Supabase Service] Seeding stands...');
      const standsData = initialStands.map(s => ({
        id: s.id,
        site: s.site,
        num: s.num,
        hall: s.hall,
        area: s.area,
        price_per_m2: s.pricePerM2,
        status: s.status,
        client_name: s.clientName || null,
        company_name: s.companyName || null,
        category: s.category || null,
        notes: s.notes || null,
      }));
      await supabase.from('stands').insert(standsData);
    }

    // 2. Contacts
    const { count: contactCount, error: cErr } = await supabase
      .from('contacts')
      .select('*', { count: 'exact', head: true });

    if (!cErr && contactCount === 0) {
      console.log('[Supabase Service] Seeding contacts...');
      const contactsData = initialContacts.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        company: c.company,
        site: c.site,
        role: c.role,
        date_added: c.dateAdded,
        notes: c.notes || null,
      }));
      await supabase.from('contacts').insert(contactsData);
    }

    // 3. Transactions
    const { count: transCount, error: tErr } = await supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true });

    if (!tErr && transCount === 0) {
      console.log('[Supabase Service] Seeding transactions...');
      const transData = initialTransactions.map(t => ({
        id: t.id,
        num: t.num,
        client_name: t.clientName,
        company_name: t.companyName,
        site: t.site,
        type: t.type,
        amount: t.amount,
        status: t.status,
        date: t.date,
        due_date: t.dueDate,
        items: t.items,
        notes: t.notes || null,
      }));
      await supabase.from('transactions').insert(transData);
    }

    // 4. Campaigns
    const { count: campCount, error: cpErr } = await supabase
      .from('campaigns')
      .select('*', { count: 'exact', head: true });

    if (!cpErr && campCount === 0) {
      console.log('[Supabase Service] Seeding campaigns...');
      const campaignsData = initialCampaigns.map(c => ({
        id: c.id,
        name: c.name,
        site: c.site,
        sent_count: c.sentCount,
        opens: c.opens,
        clicks: c.clicks,
        status: c.status,
        date: c.date,
        subject: c.subject,
        content: c.content,
      }));
      await supabase.from('campaigns').insert(campaignsData);
    }

    // 5. Tasks
    const { count: taskCount, error: tkErr } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true });

    if (!tkErr && taskCount === 0) {
      console.log('[Supabase Service] Seeding tasks...');
      const tasksData = initialTasks.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description || null,
        site: t.site,
        due_date: t.dueDate,
        priority: t.priority,
        status: t.status,
      }));
      await supabase.from('tasks').insert(tasksData);
    }

    console.log('[Supabase Service] Seeding sequence complete.');
  } catch (err) {
    console.error('[Supabase Service] Database seeding failed:', err);
  }
}

/**
 * 3. Primary CRUD service layer: Load User Data via Supabase JS SDK
 */
export async function loadUserDataFromSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    console.warn('[Supabase Service] Client offline, falling back to empty/static models.');
    return null;
  }

  try {
    await initializeDbSchema();

    // Pull from Supabase concurrently
    const [standsRes, contactsRes, transRes, campRes, tasksRes] = await Promise.all([
      supabase.from('stands').select('*'),
      supabase.from('contacts').select('*'),
      supabase.from('transactions').select('*'),
      supabase.from('campaigns').select('*'),
      supabase.from('tasks').select('*')
    ]);

    if (standsRes.error) throw standsRes.error;
    if (contactsRes.error) throw contactsRes.error;
    if (transRes.error) throw transRes.error;
    if (campRes.error) throw campRes.error;
    if (tasksRes.error) throw tasksRes.error;

    // Normalization maps database schema snake_case back into React types camelCase
    const stands: Stand[] = (standsRes.data || []).map(row => ({
      id: row.id,
      site: row.site,
      num: row.num,
      hall: row.hall,
      area: Number(row.area),
      pricePerM2: Number(row.price_per_m2),
      status: row.status,
      clientName: row.client_name || undefined,
      companyName: row.company_name || undefined,
      category: row.category || undefined,
      notes: row.notes || undefined
    }));

    const contacts: Contact[] = (contactsRes.data || []).map(row => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      company: row.company,
      site: row.site,
      role: row.role as any,
      dateAdded: row.date_added,
      notes: row.notes || undefined
    }));

    const transactions: Transaction[] = (transRes.data || []).map(row => ({
      id: row.id,
      num: row.num,
      clientName: row.client_name,
      companyName: row.company_name,
      site: row.site,
      type: row.type as any,
      amount: Number(row.amount),
      status: row.status as any,
      date: row.date,
      dueDate: row.due_date,
      items: typeof row.items === 'string' ? JSON.parse(row.items) : row.items,
      notes: row.notes || undefined
    }));

    const campaigns: Campaign[] = (campRes.data || []).map(row => ({
      id: row.id,
      name: row.name,
      site: row.site,
      sentCount: Number(row.sent_count),
      opens: Number(row.opens),
      clicks: Number(row.clicks),
      status: row.status as any,
      date: row.date,
      subject: row.subject,
      content: row.content
    }));

    const tasks: Task[] = (tasksRes.data || []).map(row => ({
      id: row.id,
      title: row.title,
      description: row.description || undefined,
      site: row.site,
      dueDate: row.due_date,
      priority: row.priority as any,
      status: row.status as any
    }));

    return { stands, contacts, transactions, campaigns, tasks };
  } catch (err: any) {
    console.error('[Supabase Service] Data load failed:', err);
    dbError = err.message || String(err);
    return null;
  }
}

/**
 * 4. Primary CRUD service layer: Atomic full-sync database update
 */
export async function saveUserDataToSupabase(data: {
  stands: Stand[];
  contacts: Contact[];
  transactions: Transaction[];
  campaigns: Campaign[];
  tasks: Task[];
}) {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    await initializeDbSchema();

    // 1. Update stands in bulk
    if (data.stands && data.stands.length > 0) {
      // Clear and rewrite matching row entries
      const standsData = data.stands.map(s => ({
        id: s.id,
        site: s.site,
        num: s.num,
        hall: s.hall,
        area: s.area,
        price_per_m2: s.pricePerM2,
        status: s.status,
        client_name: s.clientName || null,
        company_name: s.companyName || null,
        category: s.category || null,
        notes: s.notes || null,
      }));
      // Work with upsert using ID
      const { error } = await supabase.from('stands').upsert(standsData);
      if (error) throw error;
    }

    // 2. Update contacts
    if (data.contacts && data.contacts.length > 0) {
      const contactsData = data.contacts.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        company: c.company,
        site: c.site,
        role: c.role,
        date_added: c.dateAdded,
        notes: c.notes || null,
      }));
      const { error } = await supabase.from('contacts').upsert(contactsData);
      if (error) throw error;
    }

    // 3. Update transactions
    if (data.transactions && data.transactions.length > 0) {
      const transData = data.transactions.map(t => ({
        id: t.id,
        num: t.num,
        client_name: t.clientName,
        company_name: t.companyName,
        site: t.site,
        type: t.type,
        amount: t.amount,
        status: t.status,
        date: t.date,
        due_date: t.dueDate,
        items: t.items,
        notes: t.notes || null,
      }));
      const { error } = await supabase.from('transactions').upsert(transData);
      if (error) throw error;
    }

    // 4. Update campaigns
    if (data.campaigns && data.campaigns.length > 0) {
      const campaignsData = data.campaigns.map(c => ({
        id: c.id,
        name: c.name,
        site: c.site,
        sent_count: c.sentCount,
        opens: c.opens,
        clicks: c.clicks,
        status: c.status,
        date: c.date,
        subject: c.subject,
        content: c.content,
      }));
      const { error } = await supabase.from('campaigns').upsert(campaignsData);
      if (error) throw error;
    }

    // 5. Update tasks
    if (data.tasks && data.tasks.length > 0) {
      const tasksData = data.tasks.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description || null,
        site: t.site,
        due_date: t.dueDate,
        priority: t.priority,
        status: t.status,
      }));
      const { error } = await supabase.from('tasks').upsert(tasksData);
      if (error) throw error;
    }

    console.log('[Supabase Service] Core tables successfully synchronized.');
    return true;
  } catch (err: any) {
    console.error('[Supabase Service] Sync failed:', err);
    dbError = err.message || String(err);
    return false;
  }
}

/**
 * 5. Diagnostic connection stats indicator endpoint provider
 */
export function getSupabaseStatus() {
  return {
    isConfigured: !!supabaseUrl && !!supabaseAnonKey && !!databaseUrl,
    hasDatabaseUrl: !!databaseUrl,
    hasSupabaseUrl: !!supabaseUrl,
    hasAnonKey: !!supabaseAnonKey,
    dbInitialized: schemaInitialized,
    error: dbError,
    maskedUrl: databaseUrl 
      ? databaseUrl.replace(/:([^:@]+)@/, ':******@') 
      : null,
    supabaseUrl: supabaseUrl || null
  };
}
