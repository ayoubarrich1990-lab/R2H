/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SiteId, Stand, Contact, Transaction, Campaign, Task } from './types';
import { 
  initialStands, 
  initialContacts, 
  initialTransactions, 
  initialCampaigns, 
  initialTasks 
} from './initialData';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
import CrmView from './components/CrmView';
import ComptabiliteView from './components/ComptabiliteView';
import MarketingView from './components/MarketingView';
import SettingsView from './components/SettingsView';

export default function App() {
  // Global site context switcher, defaulting to R2H consolidator in Moroccan workspace
  const [selectedSite, setSelectedSite] = useState<SiteId>('r2h');
  
  // Navigation tabs 'dashboard' | 'prospects' | 'clients' | 'devis' | 'factures' | 'stands' | 'marketing' | 'parametres'
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Database states with local persistence in local storage
  const [stands, setStands] = useState<Stand[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Hydrate states with localStorage or preloaded initial values
  useEffect(() => {
    const localS = localStorage.getItem('r2h_portal_stands');
    const localC = localStorage.getItem('r2h_portal_contacts');
    const localT = localStorage.getItem('r2h_portal_transactions');
    const localM = localStorage.getItem('r2h_portal_campaigns');
    const localK = localStorage.getItem('r2h_portal_tasks');

    if (localS) setStands(JSON.parse(localS));
    else setStands(initialStands);

    if (localC) setContacts(JSON.parse(localC));
    else setContacts(initialContacts);

    if (localT) setTransactions(JSON.parse(localT));
    else setTransactions(initialTransactions);

    if (localM) setCampaigns(JSON.parse(localM));
    else setCampaigns(initialCampaigns);

    if (localK) setTasks(JSON.parse(localK));
    else setTasks(initialTasks);
  }, []);

  // Save states back to localStorage to maintain absolute data-bound precision
  useEffect(() => {
    if (stands.length > 0) localStorage.setItem('r2h_portal_stands', JSON.stringify(stands));
  }, [stands]);

  useEffect(() => {
    if (contacts.length > 0) localStorage.setItem('r2h_portal_contacts', JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    if (transactions.length > 0) localStorage.setItem('r2h_portal_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    if (campaigns.length > 0) localStorage.setItem('r2h_portal_campaigns', JSON.stringify(campaigns));
  }, [campaigns]);

  useEffect(() => {
    if (tasks.length > 0) localStorage.setItem('r2h_portal_tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Decouple tabs naming header
  const getHeaderTitle = () => {
    switch(currentTab) {
      case 'dashboard': return "Tableau de bord Général";
      case 'prospects': return "Suivi CRM — Prospects Event";
      case 'clients': return "Suivi CRM — Exposants officiels";
      case 'devis': return "Gestion de Devis Émis";
      case 'factures': return "Transactions & Facturation R2H";
      case 'stands': return "Plan d'Exposition Interactif";
      case 'marketing': return "Emailing IA — Copie Gemini";
      case 'parametres': return "Configuration Back-Office";
      default: return "R2H Communication Portal";
    }
  };

  // Switch context of CrmView for tab shortcuts
  const renderTabContent = () => {
    switch(currentTab) {
      case 'dashboard':
      case 'stands': // Stands links maps directly to Dashboard displaying the 2D layout map
        return (
          <DashboardView 
            selectedSite={selectedSite}
            stands={stands}
            setStands={setStands}
            contacts={contacts}
            transactions={transactions}
            tasks={tasks}
            setTasks={setTasks}
            setCurrentTab={setCurrentTab}
          />
        );
      case 'prospects':
        return (
          <CrmView 
            selectedSite={selectedSite}
            contacts={contacts}
            setContacts={setContacts}
          />
        );
      case 'clients':
        return (
          <CrmView 
            selectedSite={selectedSite}
            contacts={contacts}
            setContacts={setContacts}
          />
        );
      case 'devis':
        return (
          <ComptabiliteView 
            selectedSite={selectedSite}
            transactions={transactions}
            setTransactions={setTransactions}
            currentSubTab="devis"
          />
        );
      case 'factures':
        return (
          <ComptabiliteView 
            selectedSite={selectedSite}
            transactions={transactions}
            setTransactions={setTransactions}
            currentSubTab="factures"
          />
        );
      case 'marketing':
        return (
          <MarketingView 
            selectedSite={selectedSite}
            campaigns={campaigns}
            setCampaigns={setCampaigns}
          />
        );
      case 'parametres':
        return (
          <SettingsView 
            selectedSite={selectedSite}
          />
        );
      default:
        return (
          <div className="flex-1 flex items-center justify-center p-6 text-slate-400 font-sans">
            Onglet en cours de maintenance technique.
          </div>
        );
    }
  };

  return (
    <div id="root-portal-view" className="h-screen w-screen bg-[#F8F7F2] text-[#2D2D2D] flex overflow-hidden font-sans">
      
      {/* Sidebar Navigation Panel */}
      <Sidebar 
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        selectedSite={selectedSite}
      />

      {/* Primary Workspace viewport */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        
        {/* Dynamic Context Header */}
        <Header 
          selectedSite={selectedSite}
          setSelectedSite={setSelectedSite}
          title={getHeaderTitle()}
        />

        {/* Dynamic active sub-view */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {renderTabContent()}
        </main>

      </div>

    </div>
  );
}
