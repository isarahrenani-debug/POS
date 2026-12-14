import { Store, User, Bell, DollarSign, Printer, Shield } from 'lucide-react';
import { Checkbox } from "./ui/checkbox";

export function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Manage system configuration and preferences</p>
      </div>

      {/* Settings Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Store className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Store Information</h3>
              <p className="text-sm text-gray-600">Update store details</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Store Name</label>
              <input
                type="text"
                defaultValue="Tehran — Chaarsoo"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Address</label>
              <input
                type="text"
                defaultValue="Tehran, Jomhouri St., Chaarsoo Mall"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phone</label>
                <input
                  type="tel"
                  defaultValue="(555) 000-0000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  defaultValue="info@techretail.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>
        </div>

        {/* User Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#00A69E]/10 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-[#00A69E]" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">User Preferences</h3>
              <p className="text-sm text-gray-600">Personal settings</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Display Name</label>
              <input
                type="text"
                defaultValue="Zahra Kohan"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Language</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
                <option>English</option>
                <option>Spanish</option>
                <option>French</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Theme</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
                <option>Light</option>
                <option>Dark</option>
                <option>Auto</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#E95252]/10 rounded-lg flex items-center justify-center">
              <Bell className="w-5 h-5 text-[#E95252]" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              <p className="text-sm text-gray-600">Configure alerts</p>
            </div>
          </div>
          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Low stock alerts</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">New order notifications</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Repair status updates</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Daily sales summary</span>
              <Checkbox className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
          </div>
        </div>

        {/* Payment Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Payment Methods</h3>
              <p className="text-sm text-gray-600">Configure payment options</p>
            </div>
          </div>
          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Cash payments</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Credit/Debit cards</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Digital wallets</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Tax Rate (%)</label>
              <input
                type="number"
                defaultValue="10"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Receipt Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Printer className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Receipt Settings</h3>
              <p className="text-sm text-gray-600">Configure receipt format</p>
            </div>
          </div>
          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Auto-print receipts</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Show store logo</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Include warranty info</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Footer Message</label>
              <textarea
                rows={3}
                defaultValue="Thank you for shopping with us!"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Security Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Security</h3>
              <p className="text-sm text-gray-600">Manage security settings</p>
            </div>
          </div>
          <div className="space-y-4">
            <button className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity">
              Change Password
            </button>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Two-factor authentication</span>
              <Checkbox className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-700">Session timeout (30 min)</span>
              <Checkbox defaultChecked className="w-5 h-5 border-gray-300 bg-white data-[state=checked]:bg-[#00A69E] data-[state=checked]:border-[#00A69E]" />
            </label>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <button className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium">
          Cancel
        </button>
        <button className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 font-medium transition-opacity">
          Save Changes
        </button>
      </div>
    </div>
  );
}
