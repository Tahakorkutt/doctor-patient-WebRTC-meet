'use client';

import { ChangeEvent, FormEvent, useRef, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileIcon, Monitor, MonitorOff, Paperclip, Video, VideoOff } from 'lucide-react';

import Loader from '@/components/Loader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMeetingChat } from '@/hooks/useMeetingChat';
import { useWebRTC } from '@/hooks/useWebRTC';
import { getDisplayName, AuthUser } from '@/lib/auth-types';
import { api } from '@/lib/api';
import { API_URL } from '@/lib/config';
import { Meeting, MeetingMessage } from '@/lib/meeting-types';

type TelehealthMeetingRoomProps = {
  meeting: Meeting;
  user: AuthUser;
  authToken: string;
};

const connectionMessages = {
  idle: 'Bağlantı hazırlanıyor...',
  waiting: 'Karşı taraf bekleniyor...',
  negotiating: 'Güvenli bağlantı kuruluyor...',
  connected: '',
  failed: 'Bağlantı kurulamadı',
} as const;

const formatFileSize = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const resolveFileUrl = (fileUrl?: string | null) => {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('http')) return fileUrl;
  return `${API_URL}${fileUrl}`;
};

const ChatMessageBody = ({
  message,
  isMine,
}: {
  message: MeetingMessage;
  isMine: boolean;
}) => {
  const fileHref = resolveFileUrl(message.fileUrl);
  const isImage = Boolean(message.fileMime?.startsWith('image/'));

  return (
    <>
      {message.fileUrl && (
        <div className="mb-2">
          {isImage ? (
            <a href={fileHref} target="_blank" rel="noreferrer">
              <img
                src={fileHref}
                alt={message.fileName || 'Gönderilen görsel'}
                className="max-h-40 max-w-full rounded-lg object-contain"
              />
            </a>
          ) : (
            <a
              href={fileHref}
              target="_blank"
              rel="noreferrer"
              download={message.fileName || undefined}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm underline-offset-2 hover:underline ${
                isMine ? 'bg-brand/10 text-brand' : 'bg-white/10 text-white'
              }`}
            >
              <FileIcon className="size-4 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {message.fileName || 'Dosya'}
                </span>
                {message.fileSize ? (
                  <span
                    className={`block text-xs ${
                      isMine ? 'text-brand/60' : 'text-white/60'
                    }`}
                  >
                    {formatFileSize(message.fileSize)}
                  </span>
                ) : null}
              </span>
            </a>
          )}
        </div>
      )}
      {message.content &&
        message.content !== message.fileName && (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        )}
      {message.fileUrl &&
        !message.content &&
        isImage && (
          <p
            className={`text-xs ${
              isMine ? 'text-brand/60' : 'text-white/60'
            }`}
          >
            {message.fileName}
          </p>
        )}
    </>
  );
};

const TelehealthMeetingRoom = ({
  meeting,
  user,
  authToken,
}: TelehealthMeetingRoomProps) => {
  const router = useRouter();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [chatError, setChatError] = useState('');
  const [remoteScreenFit, setRemoteScreenFit] = useState(false);
  const isDoctor = user.role === 'doctor';
  const otherPerson = isDoctor ? meeting.patient : meeting.doctor;
  const displayName = getDisplayName(user);

  const { messages, sendMessage, sendFile, isUploading } = useMeetingChat(
    meeting.id,
    displayName,
    authToken,
  );
  const {
    localVideoRef,
    remoteVideoRef,
    hasRemoteVideo,
    connectionPhase,
    error,
    retry,
    mediaMode,
    hasLocalVideo,
    isCameraOn,
    toggleCamera,
    isScreenSharing,
    isRemoteScreenSharing,
    toggleScreenShare,
    mediaNotice,
  } = useWebRTC({
    meetingId: meeting.id,
    userId: user.id,
    initiatorId: meeting.doctorId || meeting.doctor?.id || '',
    authToken,
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isRemoteScreenSharing) {
      setRemoteScreenFit(true);
      return;
    }

    const video = remoteVideoRef.current;
    if (!video || !hasRemoteVideo) {
      setRemoteScreenFit(false);
      return;
    }

    const checkFit = () => {
      // Yüksek çözünürlük = ekran paylaşımı; kamerayı (genelde <1500) bozma.
      setRemoteScreenFit(video.videoWidth >= 1500);
    };

    checkFit();
    video.addEventListener('loadedmetadata', checkFit);
    video.addEventListener('resize', checkFit);
    video.addEventListener('playing', checkFit);
    const interval = window.setInterval(checkFit, 1000);

    return () => {
      video.removeEventListener('loadedmetadata', checkFit);
      video.removeEventListener('resize', checkFit);
      video.removeEventListener('playing', checkFit);
      window.clearInterval(interval);
    };
  }, [hasRemoteVideo, isRemoteScreenSharing, remoteVideoRef]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem('message') as HTMLInputElement;
    const content = input.value;

    if (!content.trim()) return;

    setChatError('');
    try {
      await sendMessage(content);
      input.value = '';
    } catch (sendError) {
      setChatError(
        sendError instanceof Error ? sendError.message : 'Mesaj gönderilemedi.',
      );
    }
  };

  const handleFilePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      console.log('[ChatFile] dosya seçilmedi');
      return;
    }

    console.log('[ChatFile] seçildi', {
      name: file.name,
      type: file.type,
      size: file.size,
    });

    setChatError('');
    try {
      console.log('[ChatFile] yükleme başlıyor...');
      await sendFile(file);
      console.log('[ChatFile] yükleme tamamlandı');
    } catch (uploadError) {
      console.log('[ChatFile] yükleme hatası', uploadError);
      setChatError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Dosya gönderilemedi.',
      );
    }
  };

  const handleLeave = async () => {
    if (isDoctor) {
      try {
        await api.endMeeting(authToken, meeting.id);
      } catch {
        // Leave even if ending fails.
      }

      router.push('/doctor');
      return;
    }

    router.push('/');
  };

  const waitingMessage =
    connectionPhase === 'failed'
      ? 'Bağlantı kurulamadı'
      : connectionMessages[connectionPhase] || 'Karşı taraf bekleniyor...';

  const overlaySubtitle =
    connectionPhase === 'failed'
      ? 'Bağlantı yeniden kurulabilir. Tekrar deneyin veya sayfayı yenileyin.'
      : isDoctor
        ? 'Hastanın görüşmeye katılması bekleniyor.'
        : 'Doktorun kamerasına bağlanılıyor.';

  return (
    <main className="flex h-screen flex-col bg-white text-brand lg:flex-row">
      <section className="flex flex-1 flex-col p-4 lg:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-brand lg:text-2xl">
              Görüşme Odası
            </h1>
            <p className="text-sm text-brand/80">
              {otherPerson
                ? isDoctor
                  ? `Hasta: ${'username' in otherPerson ? otherPerson.username : ''}`
                  : `Doktor: ${'fullName' in otherPerson ? otherPerson.fullName : ''}`
                : 'Bağlanılıyor...'}
            </p>
            {!hasRemoteVideo && connectionPhase !== 'connected' && (
              <p className="mt-1 text-xs text-amber-600">{waitingMessage}</p>
            )}
          </div>
          <Button
            onClick={handleLeave}
            className="bg-red-500 text-white hover:bg-red-500/90"
          >
            {isDoctor ? 'Görüşmeyi Bitir' : 'Ayrıl'}
          </Button>
        </div>

        {mediaNotice && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-500/10 px-4 py-3 text-sm text-amber-700">
            <p>{mediaNotice}</p>
            {mediaMode !== 'full' && (
              <Button
                type="button"
                size="sm"
                onClick={retry}
                className="bg-amber-600 text-white hover:bg-amber-600/90"
              >
                Kamerayı Aç
              </Button>
            )}
          </div>
        )}

        {error && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-500">
            <p>{error}</p>
            {connectionPhase === 'failed' && (
              <Button
                type="button"
                size="sm"
                onClick={retry}
                className="bg-red-500 text-white hover:bg-red-500/90"
              >
                Tekrar Dene
              </Button>
            )}
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          <div
            className={`relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl ${
              isScreenSharing ? 'bg-black' : 'bg-gray-100'
            }`}
          >
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`size-full min-h-[240px] ${
                isScreenSharing ? 'object-contain' : 'object-cover'
              }`}
            />
            {!isScreenSharing && (!hasLocalVideo || !isCameraOn) ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-100 px-4 text-center">
                <p className="text-sm text-brand/70">
                  {!hasLocalVideo
                    ? mediaMode === 'receive-only'
                      ? 'Kamera kapalı (izleme modu)'
                      : mediaMode === 'audio-only'
                        ? 'Kamera kapalı — yalnızca ses'
                        : 'Kamera açılıyor...'
                    : 'Kamera kapalı'}
                </p>
                {!hasLocalVideo && mediaMode !== 'full' && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={retry}
                    className="bg-brand text-white hover:bg-brand/90"
                  >
                    Kamerayı Aç
                  </Button>
                )}
              </div>
            ) : null}
            <span className="absolute bottom-3 left-3 rounded bg-black/50 px-3 py-1 text-sm text-white">
              {isScreenSharing ? 'Ekranınız' : 'Siz'}
            </span>
          </div>

          <div
            className={`relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl ${
              remoteScreenFit ? 'bg-black' : 'bg-gray-100'
            }`}
          >
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`size-full min-h-[240px] cursor-pointer ${
                remoteScreenFit ? 'object-contain' : 'object-cover'
              }`}
              onClick={(event) => {
                void event.currentTarget.play().catch(() => undefined);
              }}
            />
            {!hasRemoteVideo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-100/90 px-6 text-center">
                {connectionPhase !== 'failed' && <Loader />}
                <p className="text-brand/80">{waitingMessage}</p>
                <p className="text-xs text-brand/60">{overlaySubtitle}</p>
                {connectionPhase === 'failed' && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={retry}
                    className="mt-2 bg-brand text-white hover:bg-brand/90"
                  >
                    Tekrar Dene
                  </Button>
                )}
              </div>
            )}
            <span className="absolute bottom-3 left-3 rounded bg-black/50 px-3 py-1 text-sm text-white">
              {remoteScreenFit
                ? 'Ekran paylaşımı'
                : otherPerson  
                  ? isDoctor
                    ? 'username' in otherPerson
                      ? otherPerson.username
                      : 'Hasta'
                    : 'fullName' in otherPerson
                      ? otherPerson.fullName
                      : 'Doktor'
                  : 'Karşı taraf'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            onClick={toggleCamera}
            disabled={!hasLocalVideo || isScreenSharing}
            className={
              isCameraOn && !isScreenSharing
                ? 'bg-brand text-white hover:bg-brand/90'
                : 'bg-red-500 text-white hover:bg-red-500/90'
            }
          >
            {isCameraOn && !isScreenSharing ? (
              <>
                <VideoOff className="mr-2 size-4" />
                Kamerayı Kapat
              </>
            ) : (
              <>
                <Video className="mr-2 size-4" />
                Kamerayı Aç
              </>
            )}
          </Button>

          <Button
            type="button"
            onClick={() => void toggleScreenShare()}
            className={
              isScreenSharing
                ? 'bg-red-500 text-white hover:bg-red-500/90'
                : 'bg-brand text-white hover:bg-brand/90'
            }
          >
            {isScreenSharing ? (
              <>
                <MonitorOff className="mr-2 size-4" />
                Paylaşımı Durdur
              </>
            ) : (
              <>
                <Monitor className="mr-2 size-4" />
                Ekran Paylaş
              </>
            )}
          </Button>
        </div>
      </section>

      <aside className="flex h-80 w-full flex-col border-t border-white/20 bg-brand-soft text-white lg:h-auto lg:w-[360px] lg:border-l lg:border-t-0">
        <div className="border-b border-white/20 px-4 py-4">
          <h2 className="font-semibold text-white">Mesajlar</h2>
          <p className="text-xs text-white/80">Görüşme sırasında yazışın</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <p className="text-center text-sm text-white/80">
              Henüz mesaj yok. İlk mesajı veya dosyayı gönderin.
            </p>
          )}

          {messages.map((message) => {
            const isMine = message.senderId === user.id;

            return (
              <div
                key={message.id}
                className={`flex gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                    isMine ? 'bg-white text-brand' : 'bg-white/20 text-white'
                  }`}
                >
                  <p
                    className={`mb-1 text-xs ${
                      isMine ? 'text-brand/70' : 'text-white/70'
                    }`}
                  >
                    {message.senderName}
                  </p>
                  <ChatMessageBody message={message} isMine={isMine} />
                </div>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>

        {chatError && (
          <p className="px-4 pb-2 text-xs text-red-200">{chatError}</p>
        )}

        <form
          onSubmit={handleSend}
          className="flex gap-2 border-t border-white/20 p-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,.pdf,.txt,.doc,.docx,.xls,.xlsx,.zip"
            onChange={(event) => void handleFilePick(event)}
          />
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="shrink-0 bg-white/20 px-3 text-white hover:bg-white/30"
            title="Dosya ekle"
          >
            <Paperclip className="size-4" />
          </Button>
          <Input
            name="message"
            placeholder={
              isUploading ? 'Dosya gönderiliyor...' : 'Mesajınızı yazın...'
            }
            disabled={isUploading}
            className="border-none bg-white/20 text-white placeholder:text-white/50"
          />
          <Button
            type="submit"
            disabled={isUploading}
            className="bg-white text-brand hover:bg-white/90"
          >
            Gönder
          </Button>
        </form>
      </aside>
    </main>
  );
};

export default TelehealthMeetingRoom;
