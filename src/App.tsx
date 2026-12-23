import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './App.css';
import BeerBubbles from './components/BeerBubbles';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import EventDetail from './components/EventDetail';
import GuestJoinModal from './components/GuestJoinModal';
import CreateEvent from './components/CreateEvent';
import JoinPage from './components/JoinPage';
import NotFoundPage from './components/NotFoundPage';
import PinGate from './components/PinGate';
import EventShareSheet from './components/EventShareSheet';

import { User, EventData } from './types';
import { useUser } from './hooks/useUser';
import {
  useRequireIdentity,
  IdentityIntent,
  peekPendingIntent,
  saveReturnTo,
  takeReturnTo,
  isOAuthReturn,
} from './hooks/useRequireIdentity';
import { buildOptionPayload, buildCommentPayload } from './utils/payloads';
import { useWebSocket } from './hooks/useWebSocket';
import { useToast } from './components/ui/toastContext';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { EmptyState } from './components/ui';
import { addVisitedEvent, getPinToken, savePinToken, clearPinToken } from './utils/storage';

// Link cũ /?eventId=<id>: chuyển (replace) sang /events/<id>, giữ nguyên các cờ query khác
// (githubLogin, googleLogin...) để luồng quay lại từ OAuth vẫn chạy (K-17).
function buildLegacyEventPath(search: string, hash: string): string | null {
  const params = new URLSearchParams(search);
  const legacyId = params.get('eventId');
  if (!legacyId) return null;
  params.delete('eventId');
  const rest = params.toString();
  return `/events/${encodeURIComponent(legacyId)}${rest ? `?${rest}` : ''}${hash}`;
}

function AppContent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState<EventData[]>([]);

  const currentEventId = useMemo(() => {
    const match = location.pathname.match(/^\/events\/([^/]+)/);
    if (match) return match[1];
    const params = new URLSearchParams(location.search);
    return params.get('eventId') || null;
  }, [location.pathname, location.search]);

  const legacyEventPath =
    location.pathname === '/' ? buildLegacyEventPath(location.search, location.hash) : null;

  const [currentEventData, setCurrentEventData] = useState<EventData | null>(null);
  // Xem kèo không cần danh tính (spec 003 D3): chỉ mở khi người dùng thao tác
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [needsPinModal, setNeedsPinModal] = useState(false);

  // Thông báo dùng ToastProvider chung (xếp hàng, aria-live)
  const toast = useToast();
  const showToast = useCallback((msg: string) => toast.show(msg, { type: 'success' }), [toast]);

  // Encapsulate user state & logic inside custom hook
  const { currentUser, loginUser, logoutUser } = useUser(showToast, setIsJoinModalOpen);

  const isCreator = Boolean(
    currentUser && currentEventData && currentUser.id === currentEventData.creatorId
  );
  const hasPinToken = Boolean(currentEventId && getPinToken(currentEventId));
  const isPinProtected = Boolean(currentEventData?.hasPin);
  const showPinModal = Boolean(
    currentEventId && (needsPinModal || (isPinProtected && !hasPinToken && !isCreator))
  );

  // Đăng nhập thiết bị khác bằng QR: link dạng /?link=<mã dùng một lần>.
  // Thay cho ?authData= cũ (chứa cả token, ai cầm link cũng giả mạo được).
  const [pendingLinkUser, setPendingLinkUser] = useState<User | null>(null);
  const redeemedCodes = useRef(new Set<string>());
  const currentUserRef = useRef(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const code = urlParams.get('link');
    const hadLegacy = urlParams.has('authData') || urlParams.has('syncUser');
    if (!code && !hadLegacy) return;

    // Xoá mã khỏi thanh địa chỉ ngay, để không lưu vào lịch sử
    urlParams.delete('link');
    urlParams.delete('authData');
    urlParams.delete('syncUser');
    const newSearch = urlParams.toString();
    navigate(location.pathname + (newSearch ? `?${newSearch}` : '') + location.hash, {
      replace: true,
    });
    if (!code || redeemedCodes.current.has(code)) return;
    redeemedCodes.current.add(code);

    const redeem = async () => {
      try {
        const res = await fetch('/api/auth/device-link/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const d = (await res.json()) as Omit<User, 'name'> & { token: string };
        const linked: User = {
          ...d,
          name: d.realName ? `${d.nickname} (${d.realName})` : d.nickname,
        };
        const current = currentUserRef.current;
        if (current && current.id === linked.id) {
          toast.show(t('device_link.already'), { type: 'info' });
        } else if (current) {
          setPendingLinkUser(linked);
        } else {
          loginUser(linked);
          toast.show(t('device_link.success'), { type: 'success' });
        }
      } catch {
        toast.show(t('device_link.redeem_failed'), { type: 'error' });
      }
    };
    void redeem();
  }, [location, navigate, loginUser, toast, t]);

  // 1. Tự động đồng bộ URL (Router mini) -> Giờ dùng react-router
  const navigateToEvent = useCallback(
    (eventId: string | null) => {
      if (eventId) {
        navigate(`/events/${eventId}`);
      } else {
        navigate('/');
        setIsJoinModalOpen(false);
      }
    },
    [navigate]
  );

  // Tải lại dữ liệu khi WebSocket kết nối lại sau khi tạm ngắt (gán bên dưới)
  const resyncRef = useRef<(() => void) | null>(null);
  const handleResync = useCallback(() => resyncRef.current?.(), []);

  // Encapsulate WebSocket logic inside custom hook
  const {
    wsRef,
    handleVoteToggle,
    handleAddOption,
    handleAddComment,
    handleLockEvent,
    handleUnlockEvent,
    handleDeleteEvent,
  } = useWebSocket({
    currentEventId,
    currentUser,
    setCurrentEventData,
    setEvents,
    navigateToEvent,
    setIsJoinModalOpen,
    onResync: handleResync,
    onError: (msg: string) => toast.show(msg, { type: 'error' }),
  });

  // Chỉ hỏi danh tính khi thao tác; đăng nhập xong thì làm tiếp đúng thao tác đó (T2.2)
  const runIntent = (intent: IdentityIntent) => {
    if (intent.type === 'CREATE_EVENT') {
      navigate('/new');
      return;
    }
    // Chỉ làm tiếp khi người dùng vẫn đang ở đúng kèo đã bấm
    if (intent.eventId !== currentEventId) return;
    if (intent.type === 'VOTE') {
      handleVoteToggle(intent.eventId, intent.optionId);
      return;
    }
    if (!currentUser) return;
    if (intent.type === 'ADD_OPTION') {
      handleAddOption(
        buildOptionPayload(currentUser, intent.eventId, intent.optType, intent.value)
      );
    } else if (intent.type === 'ADD_COMMENT') {
      handleAddComment(buildCommentPayload(currentUser, intent.eventId, intent.content));
    }
  };
  const openSignIn = useCallback(() => {
    saveReturnTo(window.location.pathname);
    setIsJoinModalOpen(true);
  }, []);
  const { requireIdentity, cancelPending } = useRequireIdentity({
    hasIdentity: Boolean(currentUser),
    run: runIntent,
    openSignIn,
  });
  // Vừa đăng nhập Google/GitHub xong (trang bị tải lại về "/"): đưa về đúng trang cũ (K-16)
  useEffect(() => {
    if (!isOAuthReturn(window.location.search)) return;
    const returnTo = takeReturnTo();
    if (returnTo && returnTo !== window.location.pathname) {
      navigate(returnTo + window.location.search, { replace: true });
    }
  }, [navigate]);

  // Rời khỏi kèo đã bấm (về Lounge, sang kèo khác) thì bỏ thao tác đang chờ
  useEffect(() => {
    if (isOAuthReturn(location.search)) return;
    const pending = peekPendingIntent();
    if (pending && 'eventId' in pending && pending.eventId !== currentEventId) cancelPending();
  }, [currentEventId, cancelPending, location.search]);

  const handleVoteWithIdentity = (eventId: string, optionId: string) =>
    requireIdentity({ type: 'VOTE', eventId, optionId });

  // 2. Gọi API lấy dữ liệu ban đầu
  const fetchEvents = useCallback(async () => {
    try {
      const response = await fetch('/api/events');
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (error) {
      console.error('Không thể gọi API lấy danh sách kèo:', error);
    }
  }, []);

  const fetchEventDetail = useCallback(
    async (id: string) => {
      try {
        const pinToken = getPinToken(id);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (pinToken) {
          headers['X-Pin-Token'] = pinToken;
        }
        if (currentUser?.token) {
          headers['Authorization'] = `Bearer ${currentUser.token}`;
        }
        const response = await fetch(`/api/events/${id}`, { headers });
        if (response.ok) {
          const data = await response.json();
          setCurrentEventData(data);
          // If we are verified as creator via userId/Google/GitHub on another device, send JOIN_EVENT now that data is loaded
          const isCreator = currentUser && currentUser.id === data.creatorId;
          if (isCreator && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                type: 'JOIN_EVENT',
                eventId: id,
                pinToken: pinToken || undefined,
                authToken: currentUser?.token || undefined,
              })
            );
          }
        } else if (response.status === 403) {
          clearPinToken(id);
          setNeedsPinModal(true);
        }
      } catch (error) {
        console.error(`Không thể gọi API lấy chi tiết kèo ${id}:`, error);
      }
    },
    [currentUser, wsRef]
  );

  useEffect(() => {
    resyncRef.current = () => {
      if (currentEventId) fetchEventDetail(currentEventId);
      else fetchEvents();
    };
  }, [currentEventId, fetchEventDetail, fetchEvents]);

  // Tải dữ liệu khi chuyển trang
  useEffect(() => {
    let isCancelled = false;

    if (currentEventId) {
      addVisitedEvent(currentEventId);
      const pinToken = getPinToken(currentEventId);

      const loadEventDetail = async () => {
        try {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (pinToken) headers['X-Pin-Token'] = pinToken;
          if (currentUser?.token) headers['Authorization'] = `Bearer ${currentUser.token}`;
          const response = await fetch(`/api/events/${currentEventId}`, { headers });
          if (isCancelled) return;
          if (response.ok) {
            const data = await response.json();
            setCurrentEventData(data);
            const isCreator = currentUser && currentUser.id === data.creatorId;
            if (isCreator && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({
                  type: 'JOIN_EVENT',
                  eventId: currentEventId,
                  pinToken: pinToken || undefined,
                  authToken: currentUser?.token || undefined,
                })
              );
            }
          } else if (response.status === 403) {
            clearPinToken(currentEventId);
            setNeedsPinModal(true);
          }
        } catch (error) {
          console.error(`Không thể gọi API lấy chi tiết kèo ${currentEventId}:`, error);
        }
      };

      loadEventDetail();

      if (pinToken && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'JOIN_EVENT',
            eventId: currentEventId,
            pinToken,
            authToken: currentUser?.token || undefined,
          })
        );
      }
    } else {
      const loadEvents = async () => {
        try {
          const response = await fetch('/api/events');
          if (isCancelled) return;
          if (response.ok) {
            const data = await response.json();
            setEvents(data);
          }
        } catch (error) {
          console.error('Không thể gọi API lấy danh sách kèo:', error);
        }
      };
      loadEvents();

      // Đăng ký WebSocket JOIN_DASHBOARD
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'JOIN_DASHBOARD' }));
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [currentEventId, currentUser, wsRef]);

  // Bấm "Tạo kèo": có danh tính thì sang /new, chưa có thì hỏi trước rồi sang /new
  const handleCreateEventClick = () => requireIdentity({ type: 'CREATE_EVENT' });

  const handleGuestJoinSubmit = ({
    id,
    nickname,
    realName,
    username,
    token,
  }: {
    id?: string;
    nickname: string;
    realName: string;
    username: string;
    token?: string;
  }) => {
    const userId = id || 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    const user: User = {
      id: userId,
      nickname,
      realName,
      username,
      name: realName ? `${nickname} (${realName})` : nickname,
      authMethod: 'guest',
      token,
    };
    loginUser(user);
    setIsJoinModalOpen(false);
  };

  const handleGoogleAuthSuccess = ({
    sub,
    email,
    name,
    given_name,
    picture,
    credential: _credential,
    token,
  }: {
    sub: string;
    email: string;
    name: string;
    given_name: string;
    picture: string;
    credential: string;
    token?: string;
  }) => {
    const displayName = given_name || name || email;
    const realName = name || given_name || '';
    const user: User = {
      id: 'usr_google_' + sub,
      nickname: displayName,
      realName,
      username: email,
      name: realName ? `${displayName} (${realName})` : displayName,
      email,
      avatar: picture,
      googleId: sub,
      authMethod: 'google',
      token,
    };
    loginUser(user);
    setIsJoinModalOpen(false);
  };

  const handleSignOut = () => {
    logoutUser();
    navigateToEvent(null);
  };

  // Trích xuất danh sách các biệt danh đang được dùng trong kèo
  const getUsedNicknames = (eventData: EventData | null) => {
    if (!eventData) return [];
    const names = new Set<string>();

    if (eventData.options) {
      eventData.options.forEach((opt) => {
        if (opt.creatorNickname) {
          names.add(opt.creatorNickname);
        }
      });
    }

    if (eventData.votes) {
      eventData.votes.forEach((v) => {
        if (v.userNickname) {
          names.add(v.userNickname);
        }
      });
    }

    if (eventData.comments) {
      eventData.comments.forEach((c) => {
        if (c.userNickname) {
          names.add(c.userNickname);
        }
      });
    }

    return Array.from(names);
  };

  return (
    <>
      {/* Background sủi bọt bia cực chill */}
      <BeerBubbles />

      {/* Header điều khiển và thông tin người dùng */}
      <Header
        currentUser={currentUser}
        onGoHome={() => navigateToEvent(null)}
        onSignOut={currentUser ? handleSignOut : undefined}
        onSignIn={() => {
          // Đăng nhập chủ động từ header: không làm tiếp thao tác cũ nào
          cancelPending();
          saveReturnTo(window.location.pathname);
          setIsJoinModalOpen(true);
        }}
      />

      {/* Phần nội dung chính của sòng nhậu */}
      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              legacyEventPath ? (
                <Navigate to={legacyEventPath} replace />
              ) : (
                <Dashboard
                  events={events}
                  view="lounge"
                  onSelectEvent={navigateToEvent}
                  onCreateEventClick={handleCreateEventClick}
                  currentUser={currentUser}
                />
              )
            }
          />
          <Route
            path="/mine"
            element={
              <Dashboard
                events={events}
                view="my-events"
                onSelectEvent={navigateToEvent}
                onCreateEventClick={handleCreateEventClick}
                currentUser={currentUser}
              />
            }
          />
          <Route
            path="/new"
            element={
              currentUser ? (
                <CreateEvent
                  currentUser={currentUser}
                  onCancel={() => navigateToEvent(null)}
                  onCreateSuccess={(newEventId) => {
                    fetchEvents(); // Tải lại danh sách
                    // Tới kèo mới tạo kèm bảng chia sẻ một lần (link + QR)
                    navigate(`/events/${newEventId}?created=1`);
                  }}
                />
              ) : (
                <section className="mx-auto w-full max-w-[520px] py-10">
                  <EmptyState
                    headingLevel={2}
                    title={t('create_event.sign_in_title')}
                    description={t('create_event.sign_in_message')}
                    actionLabel={t('create_event.sign_in_action')}
                    onAction={handleCreateEventClick}
                  />
                </section>
              )
            }
          />
          <Route
            path="/join"
            element={<JoinPage events={events} onSelectEvent={navigateToEvent} />}
          />
          <Route
            path="/events/:id"
            element={
              currentEventId && showPinModal ? (
                <PinGate
                  eventId={currentEventId}
                  eventTitle={currentEventData?.title}
                  onSuccess={(pinToken) => {
                    if (!currentEventId) return;
                    savePinToken(currentEventId, pinToken);
                    setNeedsPinModal(false);
                    fetchEventDetail(currentEventId);
                    // Send JOIN_EVENT with pinToken now that we have it
                    if (wsRef.current?.readyState === WebSocket.OPEN) {
                      wsRef.current.send(
                        JSON.stringify({
                          type: 'JOIN_EVENT',
                          eventId: currentEventId,
                          pinToken,
                          authToken: currentUser?.token || undefined,
                        })
                      );
                    }
                  }}
                  onBack={() => navigateToEvent(null)}
                />
              ) : currentEventId ? (
                <>
                  <EventShareSheet eventId={currentEventId} eventTitle={currentEventData?.title} />
                  <EventDetail
                    eventId={currentEventId}
                    eventData={currentEventData}
                    currentUser={currentUser}
                    onBack={() => navigateToEvent(null)}
                    onVoteToggle={handleVoteWithIdentity}
                    onRequireIdentity={requireIdentity}
                    onAddOption={handleAddOption}
                    onAddComment={handleAddComment}
                    onLockEvent={handleLockEvent}
                    onUnlockEvent={handleUnlockEvent}
                    onDeleteEvent={handleDeleteEvent}
                  />
                </>
              ) : null
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {/* Modal yêu cầu nhập biệt danh và định danh khi vào sòng hoặc tạo kèo */}
      <ConfirmDialog
        isOpen={Boolean(pendingLinkUser)}
        title={t('device_link.switch_title')}
        message={t('device_link.switch_message', {
          current: currentUser?.nickname ?? '',
          next: pendingLinkUser?.nickname ?? '',
        })}
        confirmLabel={t('device_link.switch_confirm')}
        cancelLabel={t('device_link.switch_cancel')}
        onCancel={() => setPendingLinkUser(null)}
        onConfirm={() => {
          if (!pendingLinkUser) return;
          logoutUser();
          loginUser(pendingLinkUser);
          setPendingLinkUser(null);
          toast.show(t('device_link.success'), { type: 'success' });
        }}
      />

      <GuestJoinModal
        // Không chồng lên hộp nhập PIN (K-3): nhập PIN trước, hỏi danh tính sau
        isOpen={isJoinModalOpen && !showPinModal}
        onClose={() => {
          cancelPending();
          setIsJoinModalOpen(false);
        }}
        onSubmit={handleGuestJoinSubmit}
        onGoogleSuccess={handleGoogleAuthSuccess}
        usedNicknames={currentEventData ? getUsedNicknames(currentEventData) : []}
      />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
