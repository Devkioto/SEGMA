import React from 'react';
import ProfileLayout from './ProfileLayout';
import { ChevronDown } from "lucide-react";

function ProfileInfo({ user }) {  // Accept user as prop
    const [changeEmail, setChangeEmail] = React.useState(false);
    const [changePassword, setChangePassword] = React.useState(false);
    const [newsletterConsent, setNewsletterConsent] = React.useState(false);
    const [privacyNoticeRead, setPrivacyNoticeRead] = React.useState(false);
    
    return (
        <ProfileLayout>
            <div className="mx-auto ml-4 mr-4 px-4 py-8 font-sans">
                <div className="space-y-8">
                  {/* Account Information Header */}
                  <div>
                    <h1 className="text-lg font-medium text-gray-800 pb-2 border-b border-gray-200">
                      ACCOUNT INFORMATION
                    </h1>
                  </div>
              
                  {/* Contact Information */}
                  <div className="space-y-6">
                    <h2 className="text-sm font-medium text-gray-600">
                      CONTACT INFORMATION
                    </h2>
              
                    <div className="space-y-4">
                      {/* Title */}
                      <div>
                        <label className="block text-xs mb-1">
                          Title <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                            defaultValue="Mr"
                          >
                            <option value="Mr">Mr</option>
                            <option value="Mrs">Mrs</option>
                            <option value="Miss">Miss</option>
                            <option value="Ms">Ms</option>
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                            <ChevronDown className="h-4 w-4 text-gray-500" />
                          </div>
                        </div>
                      </div>
              
                      {/* Name Fields */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs mb-1">
                            First name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            defaultValue={user?.first_name || ''}
                            className="w-full px-4 py-2 border border-gray-300 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">
                            Last Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            defaultValue={user?.last_name || ''}
                            className="w-full px-4 py-2 border border-gray-300 rounded"
                          />
                        </div>
                      </div>
              
                      {/* Change Email/Password Toggles */}
                      <div className="space-y-2">
                        <div className="flex items-center">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={changeEmail}
                              onChange={() => setChangeEmail(!changeEmail)}
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#C40D2E]"></div>
                            <span className="ml-3 text-sm font-medium text-gray-700">
                              Change Email
                            </span>
                          </label>
                        </div>
                        <div className="flex items-center">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={changePassword}
                              onChange={() => setChangePassword(!changePassword)}
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#C40D2E]"></div>
                            <span className="ml-3 text-sm font-medium text-gray-700">
                              Change Password
                            </span>
                          </label>
                        </div>
                      </div>
              
                      {/* Date of Birth */}
                      <div>
                        <label className="block text-xs mb-1">Date of Birth</label>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="relative">
                            <select
                              className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                              defaultValue="5"
                            >
                              {Array.from({ length: 31 }, (_, i) => (
                                <option key={i + 1} value={i + 1}>
                                  {i + 1}
                                </option>
                              ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                              <ChevronDown className="h-4 w-4 text-gray-500" />
                            </div>
                          </div>
                          <div className="relative">
                            <select
                              className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                              defaultValue="February"
                            >
                              {[
                                "January",
                                "February",
                                "March",
                                "April",
                                "May",
                                "June",
                                "July",
                                "August",
                                "September",
                                "October",
                                "November",
                                "December",
                              ].map((month) => (
                                <option key={month} value={month}>
                                  {month}
                                </option>
                              ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                              <ChevronDown className="h-4 w-4 text-gray-500" />
                            </div>
                          </div>
                          <div className="relative">
                            <select
                              className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                              defaultValue="2004"
                            >
                              {Array.from({ length: 100 }, (_, i) => (
                                <option key={2025 - i} value={2025 - i}>
                                  {2025 - i}
                                </option>
                              ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                              <ChevronDown className="h-4 w-4 text-gray-500" />
                            </div>
                          </div>
                        </div>
                      </div>
                                
                      {/* Country/Region */}
                      <div>
                        <label className="block text-xs mb-1">
                          Country/Region <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                            defaultValue="Morocco"
                          >
                            <option value="Morocco">Morocco</option>
                            <option value="USA">United States</option>
                            <option value="UK">United Kingdom</option>
                            <option value="France">France</option>
                            <option value="Germany">Germany</option>
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                            <ChevronDown className="h-4 w-4 text-gray-500" />
                          </div>
                        </div>
                      </div>
                                
                      {/* Language */}
                      <div>
                        <label className="block text-xs mb-1">
                          Select your language <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            className="w-full px-4 py-2 border border-gray-300 rounded appearance-none bg-white pr-10"
                            defaultValue="English"
                          >
                            <option value="English">English</option>
                            <option value="French">French</option>
                            <option value="Arabic">Arabic</option>
                            <option value="Spanish">Spanish</option>
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                            <ChevronDown className="h-4 w-4 text-gray-500" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                                
                  {/* Preferences */}
                  <div className="space-y-6">
                    <h2 className="text-sm font-medium text-gray-600">YOUR PREFERENCES</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="relative">
                        <div className="flex justify-between border border-gray-300 rounded px-4 py-2">
                          <span className="text-gray-700">Interests</span>
                          <ChevronDown className="h-4 w-4 text-gray-500" />
                        </div>
                      </div>
                      <div className="relative">
                        <div className="flex justify-between border border-gray-300 rounded px-4 py-2">
                          <span className="text-gray-700">Favourite Collections (6)</span>
                          <ChevronDown className="h-4 w-4 text-gray-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                                
                  {/* Newsletter */}
                  <div className="space-y-6">
                    <h2 className="text-sm font-medium text-gray-600">NEWSLETTER</h2>
                    <div className="space-y-2">
                      <div className="flex items-start gap-3">
                        <label className="relative inline-flex items-center cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={newsletterConsent}
                            onChange={() => setNewsletterConsent(!newsletterConsent)}
                          />
                          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#C40D2E]"></div>
                        </label>
                        <div className="text-sm text-gray-700">
                          I agree that SEGMA sends me its newsletter via email and consent that SEGMA processes my personal data for this purpose. I confirm to have read and understood the{" "}
                          <span className="font-medium">Privacy Notice</span>. I can always unsubscribe by clicking the opt-out link in the email.
                        </div>
                      </div>
                      <div className="flex items-center">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={privacyNoticeRead}
                            onChange={() => setPrivacyNoticeRead(!privacyNoticeRead)}
                          />
                          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#C40D2E]"></div>
                          <span className="ml-3 text-sm font-medium text-gray-700">
                            I have read the Privacy notice
                            <span className="text-red-500">*</span>
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                                
                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button className="bg-red-700 hover:bg-red-800 text-white font-medium py-2 px-6 rounded text-sm uppercase">
                      Save my information
                    </button>
                    <button className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2 px-6 rounded text-sm uppercase">
                      Delete my account
                    </button>
                  </div>
                                
                  {/* Address Book */}
                  <div className="mt-12">
                    <h1 className="text-lg font-medium text-gray-800 pb-2 border-b border-gray-200">
                      ADDRESS BOOK
                    </h1>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
                      {/* Default Shipping Address */}
                      <div>
                        <h2 className="text-sm font-medium text-gray-600 mb-4">
                          DEFAULT SHIPPING ADDRESS
                        </h2>
                        <p className="text-sm text-gray-700">
                          You have no default shipping address in your address book.
                        </p>
                      </div>
                                
                      {/* Default Billing Address */}
                      <div>
                        <h2 className="text-sm font-medium text-gray-600 mb-4">
                          DEFAULT BILLING ADDRESS
                        </h2>
                        <p className="text-sm text-gray-700">
                          You have no default billing address in your address book.
                        </p>
                      </div>
                    </div>
                                
                    {/* Additional Addresses */}
                    <div className="mt-8">
                      <h2 className="text-sm font-medium text-gray-600 mb-6">
                        MY ADDITIONAL ADDRESSES
                      </h2>
                      <div className="flex justify-center">
                        <button className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2 px-6 rounded text-sm uppercase">
                          Add new address
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
            </div>
        </ProfileLayout>
    );
}

export default ProfileInfo;