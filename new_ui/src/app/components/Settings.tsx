import { useState } from 'react';
import { User, Bell, Shield, Palette, Twitter } from 'lucide-react';

export function Settings() {
  const [activeSetting, setActiveSetting] = useState('profile');

  const menuItems = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'social', label: 'Social Connections', icon: Twitter },
  ];

  const renderContent = () => {
    switch (activeSetting) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-4">Profile Settings</h2>
              <p className="text-white/60 mb-6">Manage your profile information</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/80 mb-2">Display Name</label>
                <input
                  type="text"
                  placeholder="Your display name"
                  className="w-full px-4 py-3 rounded-lg bg-black/40 border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:border-white/20 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-white/80 mb-2">Bio</label>
                <textarea
                  placeholder="Tell us about yourself"
                  rows={4}
                  className="w-full px-4 py-3 rounded-lg bg-black/40 border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:border-white/20 transition-all resize-none"
                />
              </div>
              <div>
                <label className="block text-sm text-white/80 mb-2">Wallet Address</label>
                <input
                  type="text"
                  value="3K68...AZTC"
                  disabled
                  className="w-full px-4 py-3 rounded-lg bg-black/40 border border-white/10 text-white/60 cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        );
      case 'notifications':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-4">Notification Settings</h2>
              <p className="text-white/60 mb-6">Manage how you receive notifications</p>
            </div>
            <div className="space-y-4">
              {['ETF Performance Updates', 'New Rewards Available', 'Trading Activity', 'Platform Updates'].map(
                (item, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-black/40 rounded-lg border border-white/10">
                    <span>{item}</span>
                    <button className="w-12 h-6 rounded-full bg-emerald-500 relative">
                      <div className="w-5 h-5 rounded-full bg-white absolute right-0.5 top-0.5"></div>
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        );
      case 'security':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-4">Security Settings</h2>
              <p className="text-white/60 mb-6">Manage your account security</p>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-black/40 rounded-lg border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">Two-Factor Authentication</span>
                  <span className="text-sm text-emerald-400">Enabled</span>
                </div>
                <p className="text-sm text-white/60">Add an extra layer of security to your account</p>
              </div>
              <div className="p-4 bg-black/40 rounded-lg border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">Wallet Signature Required</span>
                  <span className="text-sm text-emerald-400">Enabled</span>
                </div>
                <p className="text-sm text-white/60">Require wallet signature for transactions</p>
              </div>
            </div>
          </div>
        );
      case 'appearance':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-4">Appearance Settings</h2>
              <p className="text-white/60 mb-6">Customize how MTF looks</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/80 mb-3">Theme</label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-black border-2 border-emerald-500 rounded-lg cursor-pointer">
                    <div className="w-full h-24 bg-black rounded mb-2"></div>
                    <p className="text-center">Dark</p>
                  </div>
                  <div className="p-4 bg-white/5 border-2 border-white/10 rounded-lg cursor-pointer opacity-50">
                    <div className="w-full h-24 bg-white rounded mb-2"></div>
                    <p className="text-center">Light (Coming Soon)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'social':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-4">Social Connections</h2>
              <p className="text-white/60 mb-6">Connect your social accounts</p>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-black/40 rounded-lg border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Twitter className="w-5 h-5" />
                  <div>
                    <p className="font-medium">Twitter / X</p>
                    <p className="text-sm text-white/60">Not connected</p>
                  </div>
                </div>
                <button className="px-4 py-2 rounded-lg bg-emerald-500 text-black hover:bg-emerald-400 transition-all text-sm">
                  Connect
                </button>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl mb-2">Settings</h1>
        <p className="text-white/60">Manage your account preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-zinc-900 rounded-xl border border-white/10 p-4">
            <div className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSetting(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      activeSetting === item.id
                        ? 'bg-white/10 text-white'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-sm">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          <div className="bg-zinc-900 rounded-xl border border-white/10 p-8">
            {renderContent()}
            
            <div className="mt-8 pt-6 border-t border-white/10 flex gap-4">
              <button className="px-6 py-3 rounded-lg bg-emerald-500 text-black hover:bg-emerald-400 transition-all">
                Save Changes
              </button>
              <button className="px-6 py-3 rounded-lg border border-white/10 text-white/80 hover:bg-white/5 hover:border-white/20 transition-all">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
