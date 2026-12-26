import { useEffect, useState, type FormEvent } from 'react';
import { useAuth, type AuthActionErrorReason } from '@/modules/auth';
import { useI18n } from '@/modules/i18n';
import type { CloudSyncStatus, ProgressSnapshot } from '@/modules/save';

export interface AuthModalProps {
  readonly syncStatus: CloudSyncStatus;
  readonly onResolveKeepLocal?: (local: ProgressSnapshot, remoteRevision: number) => void;
  readonly onResolveRestoreRemote?: (remote: ProgressSnapshot) => void;
  readonly onRetrySave?: () => void;
}

function errorLabel(reason: AuthActionErrorReason, isZh: boolean): string {
  switch (reason) {
    case 'not_configured':
      return isZh
        ? '当前环境尚未接入 Aeris 账户服务，你可以继续作为游客完整游玩。'
        : 'Aeris unified account is not connected in this environment. You can continue playing the full case as a guest.';
    case 'invalid_credentials':
      return isZh
        ? '账号或密码不正确，请核对后重试。'
        : 'Invalid username or password. Please check and try again.';
    case 'password_mismatch':
      return isZh ? '两次输入的密码不一致。' : 'Passwords do not match.';
    case 'terms_required':
      return isZh
        ? '注册 Aeris 账户前请先确认同意服务条款与隐私政策。'
        : 'Please accept the Aeris terms and privacy policy to register.';
    case 'rate_limited':
      return isZh
        ? '尝试过于频繁，请稍后再试。'
        : 'Too many attempts. Please wait a moment and try again.';
    case 'conflict':
      return isZh
        ? '该 Aeris 用户名已被注册。'
        : 'That Aeris username is already registered.';
    case 'network_error':
      return isZh
        ? '网络暂时不可达，不影响游客继续游玩。'
        : 'Network unavailable. You can keep playing as a guest.';
    default:
      return isZh
        ? '账户操作暂时失败，你可以继续作为游客游玩。'
        : 'Account action failed. You can keep playing as a guest.';
  }
}

export function AuthModal({
  syncStatus,
  onResolveKeepLocal,
  onResolveRestoreRemote,
  onRetrySave,
}: AuthModalProps) {
  const { locale } = useI18n();
  const isZh = locale === 'zh-CN';
  const { isConfigured, modalMode, openAuthModal, closeAuthModal, signIn, register } =
    useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!modalMode && syncStatus.state !== 'conflict') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalMode) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalMode, syncStatus.state, closeAuthModal]);

  // Conflict resolution dialog takes priority when both local and cloud saves diverge.
  if (syncStatus.state === 'conflict') {
    const { localSnapshot, remoteSnapshot } = syncStatus;
    return (
      <div
        className="d04-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-conflict-title"
        data-testid="save-conflict-dialog"
      >
        <div className="d04-dialog">
          <p className="d04-kicker">
            {isZh ? '云存档冲突 · 请手动选择' : 'CLOUD SAVE CONFLICT · CHOOSE ONE'}
          </p>
          <h2 id="save-conflict-title" className="d04-title">
            {isZh
              ? '当前进度与云端存档不一致'
              : 'Current progress differs from cloud save'}
          </h2>
          <p className="d04-body">
            {isZh
              ? '不会自动覆盖你的任一进度。请确认要保留哪一份调查状态：'
              : 'Neither save will be overwritten automatically. Choose which progress to keep:'}
          </p>

          <div className="d04-conflict-grid">
            <div className="d04-conflict-col">
              <div className="d04-conflict-label">
                {isZh ? '当前会话进度' : 'CURRENT SESSION'}
              </div>
              <div className="d04-conflict-meta">
                {isZh ? '阶段' : 'Stage'}: {localSnapshot.stage} ·{' '}
                {isZh ? '指证' : 'Triggers'}: {localSnapshot.resolvedTriggerIds.length}
              </div>
              <div className="d04-conflict-meta">
                {isZh ? '结局' : 'Ending'}:{' '}
                {localSnapshot.endingId ?? (isZh ? '进行中' : 'In progress')}
              </div>
              <div className="d04-conflict-meta">
                {localSnapshot.updatedAt.slice(0, 19).replace('T', ' ')}
              </div>
            </div>

            <div className="d04-conflict-col">
              <div className="d04-conflict-label">
                {isZh
                  ? `云端存档 (rev ${remoteSnapshot.revision})`
                  : `CLOUD SAVE (rev ${remoteSnapshot.revision})`}
              </div>
              <div className="d04-conflict-meta">
                {isZh ? '阶段' : 'Stage'}: {remoteSnapshot.stage} ·{' '}
                {isZh ? '指证' : 'Triggers'}: {remoteSnapshot.resolvedTriggerIds.length}
              </div>
              <div className="d04-conflict-meta">
                {isZh ? '结局' : 'Ending'}:{' '}
                {remoteSnapshot.endingId ?? (isZh ? '进行中' : 'In progress')}
              </div>
              <div className="d04-conflict-meta">
                {remoteSnapshot.updatedAt.slice(0, 19).replace('T', ' ')}
              </div>
            </div>
          </div>

          <div className="d04-actions">
            <button
              type="button"
              className="btn-cta"
              data-testid="conflict-keep-local"
              onClick={() => onResolveKeepLocal?.(localSnapshot, remoteSnapshot.revision)}
            >
              {isZh ? '保留当前并上传云端' : 'Keep current & upload'}
            </button>
            <button
              type="button"
              className="btn-outline"
              data-testid="conflict-restore-remote"
              onClick={() => onResolveRestoreRemote?.(remoteSnapshot)}
            >
              {isZh ? '恢复云端存档' : 'Restore cloud save'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!modalMode) {
    if (syncStatus.state === 'error' && syncStatus.reason !== 'not_configured') {
      return (
        <div
          className="d04-sync-toast"
          role="status"
          aria-live="polite"
          data-testid="save-error-banner"
        >
          <span>
            {syncStatus.reason === 'incompatible_version'
              ? isZh
                ? '云存档版本与当前不兼容，已保留原云端记录。'
                : 'Cloud save version is incompatible; remote record preserved.'
              : isZh
                ? '云存档同步失败，当前会话仍可继续游玩。'
                : 'Cloud save failed. Current session remains playable.'}
          </span>
          {onRetrySave && syncStatus.reason !== 'incompatible_version' && (
            <button type="button" className="btn-text is-bright" onClick={onRetrySave}>
              {isZh ? '重试保存' : 'Retry'}
            </button>
          )}
        </div>
      );
    }
    return null;
  }

  const isRegister = modalMode === 'register';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isConfigured) {
      setErrorMsg(errorLabel('not_configured', isZh));
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    const result = isRegister
      ? await register({
          username: username.trim(),
          password,
          confirmPassword,
          termsAccepted,
        })
      : await signIn({
          username: username.trim(),
          password,
        });
    setSubmitting(false);
    if (!result.ok) {
      setErrorMsg(errorLabel(result.reason, isZh));
    }
  }

  return (
    <div
      className="d04-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="d04-dialog">
        <div className="d04-dialog-head">
          <div>
            <p className="d04-kicker">
              {isZh
                ? 'AERIS 统一账户 · 可选云存档'
                : 'AERIS ACCOUNT · OPTIONAL CLOUD SAVE'}
            </p>
            <h2 id="auth-modal-title" className="d04-title">
              {isRegister
                ? isZh
                  ? '注册 Aeris 账户'
                  : 'Register Aeris account'
                : isZh
                  ? '登录 Aeris 账户'
                  : 'Sign in with Aeris'}
            </h2>
          </div>
          <button
            type="button"
            className="btn-text"
            onClick={closeAuthModal}
            aria-label={isZh ? '关闭对话框' : 'Close dialog'}
          >
            {isZh ? '关闭' : 'Close'}
          </button>
        </div>

        <p className="d04-body">
          {isZh
            ? '游客免登录即可完整通关。登录后仅用于跨设备保存与恢复首案进度，无独立密码库、个人中心或付费功能。'
            : 'Guests can play the entire case free without signing in. Sign-in is used solely for cross-device progress saving.'}
        </p>

        {!isConfigured ? (
          <div
            className="d04-notice"
            role="status"
            data-testid="auth-unconfigured-notice"
          >
            {isZh
              ? '当前站点环境尚未启用 Aeris 统一认证接口（跨仓 PR 待审核授权）。你现在可以直接以游客身份开始并完成全部调查。'
              : 'Aeris unified authentication is not enabled in this environment yet. You may start and complete the full investigation as a guest.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="d04-form" noValidate>
            <label className="d04-field">
              <span>{isZh ? 'Aeris 用户名' : 'Aeris username'}</span>
              <input
                type="text"
                name="username"
                autoComplete="username"
                required
                minLength={2}
                maxLength={64}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="d04-field">
              <span>{isZh ? '密码' : 'Password'}</span>
              <input
                type="password"
                name="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
                minLength={6}
                maxLength={256}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </label>

            {isRegister && (
              <>
                <label className="d04-field">
                  <span>{isZh ? '确认密码' : 'Confirm password'}</span>
                  <input
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={256}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={submitting}
                  />
                </label>

                <label className="d04-checkbox">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    disabled={submitting}
                  />
                  <span>
                    {isZh
                      ? '我已阅读并同意 Aeris 服务条款与隐私政策'
                      : 'I agree to the Aeris Terms of Service and Privacy Policy'}
                  </span>
                </label>
              </>
            )}

            {errorMsg && (
              <p className="d04-error" role="alert" data-testid="auth-error">
                {errorMsg}
              </p>
            )}

            <div className="d04-actions">
              <button type="submit" className="btn-cta" disabled={submitting}>
                {submitting
                  ? isZh
                    ? '处理中…'
                    : 'Working…'
                  : isRegister
                    ? isZh
                      ? '创建账户并保存进度'
                      : 'Register & save'
                    : isZh
                      ? '登录并同步进度'
                      : 'Sign in & sync'}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => {
                  setErrorMsg(null);
                  setPassword('');
                  setConfirmPassword('');
                  openAuthModal(isRegister ? 'sign_in' : 'register');
                }}
              >
                {isRegister
                  ? isZh
                    ? '已有账户？切换登录'
                    : 'Have an account? Sign in'
                  : isZh
                    ? '没有账户？前往注册'
                    : 'Need an account? Register'}
              </button>
            </div>
          </form>
        )}

        <div className="d04-footer-line">
          <button type="button" className="btn-text" onClick={closeAuthModal}>
            {isZh ? '暂不登录，继续作为游客游玩' : 'Continue as guest'}
          </button>
        </div>
      </div>
    </div>
  );
}
