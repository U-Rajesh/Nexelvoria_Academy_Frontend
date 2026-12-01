import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  User,
  Mail,
  Phone,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  LogOut,
  History,
  Monitor,
  AlertTriangle,
  Send,
  UserCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  BadgeCheck,
} from 'lucide-react';
import { superAdminService } from '../../services/superAdminService';
import { authService } from '../../services/authService';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import type {
  SuperAdminAccountProfile,
  SessionItem,
  LoginHistoryItem,
} from '../../types';

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-800 placeholder:text-slate-400 transition-all';
const labelCls = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5';

export const SuperAdminAccountSettingsPage: React.FC = () => {
  const { showToast } = useNotification();
  const { logout } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'email' | 'password' | 'transfer' | 'sessions'>('profile');

  // Profile State
  const [profile, setProfile] = useState<SuperAdminAccountProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileName, setProfileName] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [profileEmpCode, setProfileEmpCode] = useState('');
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Email Change State
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [isRequestingEmailOtp, setIsRequestingEmailOtp] = useState(false);
  const [isVerifyingEmailOtp, setIsVerifyingEmailOtp] = useState(false);
  const [emailOtpRequested, setEmailOtpRequested] = useState(false);
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Password Change State
  const [currentPw, setCurrentPw] = useState('');
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [isSavingPw, setIsSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Ownership Transfer State
  const [transferName, setTransferName] = useState('');
  const [transferEmail, setTransferEmail] = useState('');
  const [transferMobile, setTransferMobile] = useState('');
  const [transferEmpCode, setTransferEmpCode] = useState('');
  const [transferCurrentPw, setTransferCurrentPw] = useState('');
  const [transferOtpCode, setTransferOtpCode] = useState('');
  const [transferNewPw, setTransferNewPw] = useState('');
  const [transferConfirmPw, setTransferConfirmPw] = useState('');
  const [isInitiatingTransfer, setIsInitiatingTransfer] = useState(false);
  const [isCompletingTransfer, setIsCompletingTransfer] = useState(false);
  const [transferInitiated, setTransferInitiated] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);

  // Sessions & Login History
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [history, setHistory] = useState<LoginHistoryItem[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [busySession, setBusySession] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoadingProfile(true);
    const res = await superAdminService.getAccountProfile();
    setIsLoadingProfile(false);
    if (res.success && res.data) {
      setProfile(res.data);
      setProfileName(res.data.name || '');
      setProfileMobile(res.data.mobile || '');
      setProfileEmpCode(res.data.employeeCode || '');
    } else {
      setProfileError(res.error || 'Failed to load Super Admin account details.');
    }
  }, []);

  const loadSessionsAndHistory = useCallback(async () => {
    setIsLoadingSessions(true);
    const [s, h] = await Promise.all([authService.getActiveSessions(), authService.getLoginHistory()]);
    setIsLoadingSessions(false);
    if (s.success) setSessions(s.data);
    if (h.success) setHistory(h.data);
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (activeTab === 'sessions') {
      loadSessionsAndHistory();
    }
  }, [activeTab, loadSessionsAndHistory]);

  // Handle Profile Update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!profileCurrentPassword) {
      setProfileError('Current password is required to verify identity.');
      return;
    }
    setIsSavingProfile(true);
    const res = await superAdminService.updateAccountProfile({
      name: profileName.trim(),
      mobile: profileMobile.trim(),
      employeeCode: profileEmpCode.trim(),
      currentPassword: profileCurrentPassword,
    });
    setIsSavingProfile(false);
    if (res.success && res.data) {
      setProfile(res.data);
      setProfileCurrentPassword('');
      showToast({ type: 'success', title: 'Profile Updated', message: res.message || 'Super Admin profile details updated.' });
    } else {
      setProfileError(res.error || 'Failed to update profile.');
    }
  };

  // Handle Email Change Request (Step 1)
  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailMessage(null);
    if (!newEmail || !newEmail.includes('@')) {
      setEmailError('Please enter a valid new email address.');
      return;
    }
    if (!emailCurrentPassword) {
      setEmailError('Current password is required to request an email change.');
      return;
    }
    setIsRequestingEmailOtp(true);
    const res = await superAdminService.requestEmailChange({
      newEmail: newEmail.trim().toLowerCase(),
      currentPassword: emailCurrentPassword,
    });
    setIsRequestingEmailOtp(false);
    if (res.success) {
      setEmailOtpRequested(true);
      setEmailMessage(res.message || `Verification code sent to ${newEmail}. Please enter the 6-digit code below.`);
      showToast({ type: 'info', title: 'Verification Code Dispatched', message: `A 6-digit verification code was sent to ${newEmail}.` });
    } else {
      setEmailError(res.error || 'Failed to request email change code.');
    }
  };

  // Handle Email Change Verification (Step 2)
  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    if (!emailOtpCode || emailOtpCode.trim().length !== 6) {
      setEmailError('Enter the 6-digit verification code.');
      return;
    }
    setIsVerifyingEmailOtp(true);
    const res = await superAdminService.verifyEmailChange({
      newEmail: newEmail.trim().toLowerCase(),
      code: emailOtpCode.trim(),
      currentPassword: emailCurrentPassword,
    });
    setIsVerifyingEmailOtp(false);
    if (res.success && res.data) {
      setProfile(res.data);
      setEmailOtpRequested(false);
      setNewEmail('');
      setEmailOtpCode('');
      setEmailCurrentPassword('');
      showToast({ type: 'success', title: 'Email Address Updated', message: 'Your Super Admin email has been successfully verified and switched.' });
    } else {
      setEmailError(res.error || 'Email verification failed.');
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (nextPw.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (nextPw !== confirmPw) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setIsSavingPw(true);
    const res = await superAdminService.changePassword({
      currentPassword: currentPw,
      newPassword: nextPw,
      confirmPassword: confirmPw,
    });
    setIsSavingPw(false);
    if (res.success) {
      showToast({ type: 'success', title: 'Password Changed', message: res.message || 'Super Admin password updated successfully.' });
      setCurrentPw('');
      setNextPw('');
      setConfirmPw('');
    } else {
      setPwError(res.error || 'Failed to update password.');
    }
  };

  // Handle Ownership Transfer Initiation (Step 1)
  const handleInitiateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    setTransferSuccess(null);
    if (!transferName.trim() || !transferEmail.trim() || !transferMobile.trim()) {
      setTransferError('Please provide all required new owner contact details.');
      return;
    }
    if (!transferCurrentPw) {
      setTransferError('Current Super Admin password is required to authorize ownership transfer.');
      return;
    }
    setIsInitiatingTransfer(true);
    const res = await superAdminService.initiateOwnershipTransfer({
      newOwnerName: transferName.trim(),
      newOwnerEmail: transferEmail.trim().toLowerCase(),
      newOwnerMobile: transferMobile.trim(),
      newOwnerEmployeeCode: transferEmpCode.trim() || undefined,
      currentPassword: transferCurrentPw,
    });
    setIsInitiatingTransfer(false);
    if (res.success) {
      setTransferInitiated(true);
      setTransferSuccess(res.message || `Transfer verification OTP dispatched to ${transferEmail}. The new owner must verify the code to complete handover.`);
      showToast({ type: 'warning', title: 'Transfer Initiated', message: `A single-use transfer code was sent to ${transferEmail}.` });
    } else {
      setTransferError(res.error || 'Failed to initiate ownership transfer.');
    }
  };

  // Handle Ownership Transfer Completion (Step 2)
  const handleCompleteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    if (!transferOtpCode || transferOtpCode.trim().length !== 6) {
      setTransferError('Please enter the 6-digit transfer code sent to the new owner email.');
      return;
    }
    if (transferNewPw.length < 8) {
      setTransferError('The new owner password must be at least 8 characters long.');
      return;
    }
    if (transferNewPw !== transferConfirmPw) {
      setTransferError('The new owner password and confirmation do not match.');
      return;
    }

    setIsCompletingTransfer(true);
    const res = await superAdminService.completeOwnershipTransfer({
      newOwnerEmail: transferEmail.trim().toLowerCase(),
      code: transferOtpCode.trim(),
      newOwnerName: transferName.trim(),
      newOwnerMobile: transferMobile.trim(),
      newOwnerEmployeeCode: transferEmpCode.trim() || undefined,
      newPassword: transferNewPw,
    });
    setIsCompletingTransfer(false);

    if (res.success) {
      showToast({
        type: 'success',
        title: 'Ownership Transferred',
        message: 'Super Admin ownership transfer is complete. All prior sessions have been terminated. Redirecting to login...',
      });
      setTimeout(() => {
        logout();
      }, 2500);
    } else {
      setTransferError(res.error || 'Failed to complete ownership transfer.');
    }
  };

  // Terminate Active Session
  const endSession = async (s: SessionItem) => {
    setBusySession(s.id);
    const res = await authService.terminateSession('', s.id);
    setBusySession(null);
    if (res.success) {
      showToast({ type: 'info', title: 'Session Terminated', message: `${s.device} was signed out.` });
      setSessions(res.data);
    } else {
      showToast({ type: 'error', title: 'Termination Failed', message: res.error || 'Please retry.' });
    }
  };

  const endOthers = async () => {
    setBusySession('others');
    const res = await authService.terminateOtherSessions();
    setBusySession(null);
    if (res.success) {
      showToast({ type: 'info', title: 'Other Sessions Signed Out', message: res.message || 'All other active sessions have been invalidated.' });
      setSessions(res.data);
    } else {
      showToast({ type: 'error', title: 'Failed to Terminate Sessions', message: res.error || 'Please retry.' });
    }
  };

  const pwCheck = {
    length: nextPw.length >= 8,
    upper: /[A-Z]/.test(nextPw),
    lower: /[a-z]/.test(nextPw),
    digit: /[0-9]/.test(nextPw),
    special: /[^A-Za-z0-9]/.test(nextPw),
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Singleton Root Authority
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1.5">
                <BadgeCheck className="w-3.5 h-3.5" /> UX_SingleSuperAdmin
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Super Admin Account & Security Governance</h1>
            <p className="text-sm text-slate-300">
              Manage root credential parameters, verified email addresses, system authentication and authorized ownership transfers.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 backdrop-blur-sm">
            <UserCheck className="w-8 h-8 text-indigo-400" />
            <div>
              <p className="text-xs text-slate-400">Current Authority</p>
              <p className="text-sm font-semibold text-white">{profile?.name || 'Super Admin'}</p>
              <p className="text-xs text-indigo-300 font-mono">{profile?.email || 'root@nexelvoria'}</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'profile'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Profile Information
          </button>
          <button
            onClick={() => setActiveTab('email')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'email'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email Verification
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'password'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Change Password
          </button>
          <button
            onClick={() => setActiveTab('transfer')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'transfer'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                : 'bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 border border-amber-500/20'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Ownership Transfer
          </button>
          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'sessions'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> Active Sessions ({sessions.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Profile Information */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" /> Super Admin Profile Details
              </h2>
              <p className="text-xs text-slate-500 mb-6">
                Update display name, contact mobile and internal employee code. Changes require password re-authentication.
              </p>

              {profileError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" /> {profileError}
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Full Name</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Mobile Number (10 Digits)</label>
                    <input
                      type="tel"
                      className={inputCls}
                      value={profileMobile}
                      onChange={(e) => setProfileMobile(e.target.value)}
                      placeholder="9876543210"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Employee Code</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={profileEmpCode}
                    onChange={(e) => setProfileEmpCode(e.target.value)}
                    placeholder="SUPER-001"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className={labelCls}>
                    Current Password <span className="text-rose-500">* (Required to save changes)</span>
                  </label>
                  <input
                    type="password"
                    className={inputCls}
                    value={profileCurrentPassword}
                    onChange={(e) => setProfileCurrentPassword(e.target.value)}
                    placeholder="Enter current password to re-authenticate"
                    required
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" isLoading={isSavingProfile}>
                    Save Profile Changes
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 bg-slate-50/70 border border-slate-200">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Persistent System Identity
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                These database identifiers remain permanent across all profile edits and ownership transfers.
              </p>
              <div className="space-y-3">
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Database Primary Key</p>
                  <p className="text-xs font-mono font-bold text-slate-800">UserId #{profile?.id || '—'}</p>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Public UUID</p>
                  <p className="text-xs font-mono text-slate-700 break-all">{profile?.publicUserId || '—'}</p>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Assigned Role</p>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-700">
                    super_admin (RoleId: 2)
                  </span>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Tenancy Scope</p>
                  <p className="text-xs font-semibold text-emerald-700">System-Wide (InstituteId: NULL)</p>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Created Timestamp</p>
                  <p className="text-xs font-mono text-slate-600">
                    {profile?.createdAt ? new Date(profile.createdAt).toLocaleString() : '—'}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Email Verification (2-Step Change) */}
      {activeTab === 'email' && (
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-600" /> Super Admin Email Address Governance
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              To prevent account lockout or unauthorized changes, changing the Super Admin email address requires single-use email verification. Your current email remains authoritative until the new email is verified.
            </p>

            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-xl mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-indigo-900 font-semibold">Authoritative Email Address</p>
                <p className="text-sm font-bold font-mono text-indigo-950">{profile?.email || 'root@nexelvoria'}</p>
              </div>
              <Badge variant="success">Verified & Authoritative</Badge>
            </div>

            {emailError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" /> {emailError}
              </div>
            )}

            {emailMessage && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> {emailMessage}
              </div>
            )}

            {!emailOtpRequested ? (
              <form onSubmit={handleRequestEmailOtp} className="space-y-4">
                <div>
                  <label className={labelCls}>New Email Address</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="new.superadmin@example.com"
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>Current Password</label>
                  <input
                    type="password"
                    className={inputCls}
                    value={emailCurrentPassword}
                    onChange={(e) => setEmailCurrentPassword(e.target.value)}
                    placeholder="Enter current password to request email switch"
                    required
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" isLoading={isRequestingEmailOtp}>
                    <Send className="w-3.5 h-3.5 mr-1.5" /> Request Verification Code
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyEmailChange} className="space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Target Email</p>
                    <p className="text-xs font-mono font-bold text-slate-800">{newEmail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmailOtpRequested(false)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    Change Email
                  </button>
                </div>

                <div>
                  <label className={labelCls}>6-Digit Verification Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    className={`${inputCls} font-mono tracking-widest text-center text-lg`}
                    value={emailOtpCode}
                    onChange={(e) => setEmailOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="000000"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Code expires in 5 minutes.</p>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={handleRequestEmailOtp}
                    disabled={isRequestingEmailOtp}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend Code
                  </button>
                  <Button type="submit" variant="primary" isLoading={isVerifyingEmailOtp}>
                    Confirm & Update Email
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}

      {/* Tab 3: Change Password */}
      {activeTab === 'password' && (
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" /> Update Super Admin Password
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              New passwords are cryptographically hashed using Argon2id (m=46MiB, t=2 passes, p=1 thread). Plaintext passwords are never stored or logged.
            </p>

            {pwError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" /> {pwError}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className={labelCls}>Current Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="Enter current password"
                  required
                />
              </div>

              <div>
                <label className={labelCls}>New Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={nextPw}
                  onChange={(e) => setNextPw(e.target.value)}
                  placeholder="Enter new strong password"
                  required
                />
              </div>

              <div>
                <label className={labelCls}>Confirm New Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              {/* Password Policy Meter */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5">
                <p className="font-semibold text-slate-700">Security Policy Requirements:</p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <span className={pwCheck.length ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-slate-400 flex items-center gap-1'}>
                    <CheckCircle2 className="w-3 h-3" /> Min 8 characters
                  </span>
                  <span className={pwCheck.upper ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-slate-400 flex items-center gap-1'}>
                    <CheckCircle2 className="w-3 h-3" /> Uppercase letter
                  </span>
                  <span className={pwCheck.lower ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-slate-400 flex items-center gap-1'}>
                    <CheckCircle2 className="w-3 h-3" /> Lowercase letter
                  </span>
                  <span className={pwCheck.digit ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-slate-400 flex items-center gap-1'}>
                    <CheckCircle2 className="w-3 h-3" /> Number (0-9)
                  </span>
                  <span className={pwCheck.special ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-slate-400 flex items-center gap-1'}>
                    <CheckCircle2 className="w-3 h-3" /> Special character
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" isLoading={isSavingPw}>
                  Update Password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Tab 4: Ownership Transfer */}
      {activeTab === 'transfer' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold">Permanent Ownership Transfer Governance</p>
              <p>
                This workflow transfers the singleton root Super Admin authority to a new authorized custodian.
                The existing account ID (<code className="font-mono font-bold">UserId #{profile?.id}</code>), role assignment, and audit history remain intact.
                Upon successful transfer, <strong>all existing browser sessions and API tokens will be revoked immediately</strong>.
              </p>
            </div>
          </div>

          <Card className="p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-600" /> Authorized Handover Procedure
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Step 1: Current Super Admin initiates transfer to new owner's email with security OTP.
              Step 2: New owner completes the handover by setting their confidential password directly.
            </p>

            {transferError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" /> {transferError}
              </div>
            )}

            {transferSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> {transferSuccess}
              </div>
            )}

            {!transferInitiated ? (
              <form onSubmit={handleInitiateTransfer} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>New Owner Full Name</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={transferName}
                      onChange={(e) => setTransferName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Kumar"
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>New Owner Email Address</label>
                    <input
                      type="email"
                      className={inputCls}
                      value={transferEmail}
                      onChange={(e) => setTransferEmail(e.target.value)}
                      placeholder="new.authority@nexelvoria.com"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>New Owner Mobile Number</label>
                    <input
                      type="tel"
                      className={inputCls}
                      value={transferMobile}
                      onChange={(e) => setTransferMobile(e.target.value)}
                      placeholder="9876543210"
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>New Owner Employee Code</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={transferEmpCode}
                      onChange={(e) => setTransferEmpCode(e.target.value)}
                      placeholder="SUPER-002"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className={labelCls}>
                    Current Super Admin Password <span className="text-rose-500">* (Required to authorize handover)</span>
                  </label>
                  <input
                    type="password"
                    className={inputCls}
                    value={transferCurrentPw}
                    onChange={(e) => setTransferCurrentPw(e.target.value)}
                    placeholder="Enter your current password to authorize transfer"
                    required
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" isLoading={isInitiatingTransfer}>
                    <Send className="w-3.5 h-3.5 mr-1.5" /> Initiate Handover & Send OTP
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCompleteTransfer} className="space-y-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-semibold text-slate-700">Designated New Owner</p>
                    <button
                      type="button"
                      onClick={() => setTransferInitiated(false)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                    >
                      Edit Recipient
                    </button>
                  </div>
                  <div className="text-xs text-slate-600 grid grid-cols-2 gap-2">
                    <div>Name: <span className="font-bold text-slate-800">{transferName}</span></div>
                    <div>Email: <span className="font-bold text-slate-800">{transferEmail}</span></div>
                    <div>Mobile: <span className="font-bold text-slate-800">{transferMobile}</span></div>
                    <div>Employee Code: <span className="font-bold text-slate-800">{transferEmpCode || 'SUPER-001'}</span></div>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>6-Digit Security Handover Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    className={`${inputCls} font-mono tracking-widest text-center text-lg`}
                    value={transferOtpCode}
                    onChange={(e) => setTransferOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="000000"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Dispatched to {transferEmail}.</p>
                </div>

                <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-lg text-xs text-amber-800">
                  The new owner sets their confidential password below. The outgoing Super Admin does not need to know this password.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>New Owner Password</label>
                    <input
                      type="password"
                      className={inputCls}
                      value={transferNewPw}
                      onChange={(e) => setTransferNewPw(e.target.value)}
                      placeholder="Enter new owner password"
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Confirm New Password</label>
                    <input
                      type="password"
                      className={inputCls}
                      value={transferConfirmPw}
                      onChange={(e) => setTransferConfirmPw(e.target.value)}
                      placeholder="Confirm new owner password"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={handleInitiateTransfer}
                    disabled={isInitiatingTransfer}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend Transfer Code
                  </button>
                  <Button type="submit" variant="danger" isLoading={isCompletingTransfer}>
                    Complete Transfer & Invalidate My Session
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}

      {/* Tab 5: Active Sessions & Audit Trail */}
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Monitor className="w-4 h-4 text-indigo-600" /> Live Authentication Sessions
              </h2>
              <p className="text-xs text-slate-500">Every active JWT session verified against dbo.NXA_UserSessions.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={loadSessionsAndHistory} isLoading={isLoadingSessions}>
                <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
              </Button>
              {sessions.length > 1 && (
                <Button variant="danger" size="sm" onClick={endOthers} isLoading={busySession === 'others'}>
                  <LogOut className="w-3.5 h-3.5 mr-1" /> Sign Out Other Sessions
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessions.map((s) => (
              <Card key={s.id} className="p-4 flex items-start justify-between border-slate-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-800">{s.device}</span>
                    {s.isCurrent && <Badge variant="success">Current Browser</Badge>}
                  </div>
                  <p className="text-[11px] font-mono text-slate-500">IP: {s.ipAddress || '—'}</p>
                  <p className="text-[11px] text-slate-400">
                    Last active: {s.lastActive ? new Date(s.lastActive).toLocaleString() : 'Just now'}
                  </p>
                </div>
                {!s.isCurrent && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => endSession(s)}
                    isLoading={busySession === s.id}
                  >
                    Revoke
                  </Button>
                )}
              </Card>
            ))}
          </div>

          <Card className="p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" /> Recent Sign-In History (AUTH-008)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-600">
                <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Timestamp</th>
                    <th className="px-3 py-2">Device / Browser</th>
                    <th className="px-3 py-2">IP Address</th>
                    <th className="px-3 py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.slice(0, 8).map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 font-mono">{new Date(h.timestamp).toLocaleString()}</td>
                      <td className="px-3 py-2">{h.device}</td>
                      <td className="px-3 py-2 font-mono">{h.ipAddress}</td>
                      <td className="px-3 py-2">
                        <Badge variant={h.status === 'success' ? 'success' : 'danger'}>
                          {h.status === 'success' ? 'Success' : 'Failed'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
