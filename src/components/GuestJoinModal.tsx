import { useState } from 'react';
import { CredentialResponse } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { Beer } from 'lucide-react';
import { Modal } from './ui';
import { GuestChooseMode } from './guest/GuestChooseMode';
import { GuestRegisterForm } from './guest/GuestRegisterForm';
import { GuestLoginForm } from './guest/GuestLoginForm';

interface GuestJoinModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSubmit: (data: {
    id?: string;
    nickname: string;
    realName: string;
    username: string;
    token?: string;
  }) => void;
  onGoogleSuccess: (data: {
    sub: string;
    email: string;
    name: string;
    given_name: string;
    picture: string;
    credential: string;
    token?: string;
  }) => void;
  usedNicknames?: string[];
}

export default function GuestJoinModal({
  isOpen,
  onClose,
  onSubmit,
  onGoogleSuccess,
  usedNicknames = [],
}: GuestJoinModalProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'choose' | 'guest' | 'guest-login'>('choose');
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleCredential = async (response: CredentialResponse) => {
    if (!response.credential) {
      setGoogleError(t('guest_modal.google_no_profile'));
      return;
    }
    setIsVerifying(true);
    setGoogleError('');
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      });
      if (!res.ok) throw new Error('Verification failed');
      const data = await res.json();
      onGoogleSuccess({
        sub: data.sub,
        email: data.email,
        name: data.name,
        given_name: data.given_name,
        picture: data.picture,
        credential: response.credential,
        token: data.token,
      });
    } catch {
      // Fallback: decode JWT client-side if server not configured
      try {
        const parts = response.credential.split('.');
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        onGoogleSuccess({
          sub: payload.sub,
          email: payload.email,
          name: payload.name,
          given_name: payload.given_name || payload.name,
          picture: payload.picture,
          credential: response.credential,
        });
      } catch {
        setGoogleError(t('guest_modal.google_verify_failed'));
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRegisterSubmit = async (formData: {
    nickname: string;
    realName: string;
    username: string;
    password: string;
  }) => {
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register-guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t('guest_modal.register_failed'));
      }

      onSubmit({
        id: data.id,
        nickname: data.nickname,
        realName: data.realName,
        username: data.username,
        token: data.token,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('guest_modal.register_failed_generic');
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (formData: { username: string; password: string }) => {
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t('guest_modal.login_failed'));
      }

      onSubmit({
        id: data.id,
        nickname: data.nickname,
        realName: data.realName,
        username: data.username,
        token: data.token,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('guest_modal.login_failed_generic');
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('guest_modal.welcome')}
      maxWidth="max-w-[460px]"
    >
      <div className="flex justify-center mb-3">
        <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary flex items-center justify-center shadow-sm">
          <Beer className="w-8 h-8" />
        </div>
      </div>

      {mode === 'choose' && (
        <GuestChooseMode
          isVerifying={isVerifying}
          googleError={googleError}
          onGoogleSuccess={handleGoogleCredential}
          onGoogleError={setGoogleError}
          onSelectGuestRegister={() => {
            setError('');
            setMode('guest');
          }}
          onSelectGuestLogin={() => {
            setError('');
            setMode('guest-login');
          }}
        />
      )}

      {mode === 'guest' && (
        <GuestRegisterForm
          usedNicknames={usedNicknames}
          isSubmitting={isSubmitting}
          error={error}
          onErrorChange={setError}
          onSubmit={handleRegisterSubmit}
          onSwitchToLogin={() => {
            setError('');
            setMode('guest-login');
          }}
          onCancel={() => {
            setError('');
            setMode('choose');
          }}
        />
      )}

      {mode === 'guest-login' && (
        <GuestLoginForm
          isSubmitting={isSubmitting}
          error={error}
          onErrorChange={setError}
          onSubmit={handleLoginSubmit}
          onSwitchToRegister={() => {
            setError('');
            setMode('guest');
          }}
          onCancel={() => {
            setError('');
            setMode('choose');
          }}
        />
      )}
    </Modal>
  );
}
