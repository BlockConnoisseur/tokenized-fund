import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Dashboard } from './components/Dashboard';
import { Listings } from './components/Listings';
import { Leaderboard } from './components/Leaderboard';
import { Portfolio } from './components/Portfolio';
import { Rewards } from './components/Rewards';
import { Settings } from './components/Settings';
import { ListNewETF } from './components/ListNewETF';
import { ETFDetail } from './components/ETFDetail';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onNavigate={setActiveTab} />;
      case 'listings':
        return <Listings onNavigate={setActiveTab} />;
      case 'leaderboard':
        return <Leaderboard />;
      case 'portfolio':
        return <Portfolio />;
      case 'rewards':
        return <Rewards />;
      case 'settings':
        return <Settings />;
      case 'list-new-etf':
        return <ListNewETF />;
      case 'etf-detail':
        return <ETFDetail onBack={() => setActiveTab('listings')} />;
      default:
        return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 flex flex-col">
        <TopBar />
        <main className="flex-1 overflow-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
