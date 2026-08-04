'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { api } from '@/lib/api';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
  {
    urls: 'turn:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

type UseWebRTCOptions = {
  meetingId: string;
  userId: string;
  initiatorId: string;
  authToken: string;
};

type RemoteSignal = {
  id: string;
  signalType: 'ready' | 'offer' | 'answer' | 'ice' | 'screen-share';
  payload:
    | RTCSessionDescriptionInit
    | RTCIceCandidateInit
    | { active: boolean }
    | { sessionId?: string }
    | Record<string, never>;
  createdAt: string;
};

export type ConnectionPhase =
  | 'idle'
  | 'waiting'
  | 'negotiating'
  | 'connected'
  | 'failed';

const toSessionDescription = (
  description: RTCSessionDescription | RTCSessionDescriptionInit,
): RTCSessionDescriptionInit => ({
  type: description.type,
  sdp: description.sdp ?? '',
});

const toIcePayload = (candidate: RTCIceCandidate): RTCIceCandidateInit =>
  candidate.toJSON();

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
    
  });

const getMediaErrorMessage = (mediaError: unknown): string => {
  if (mediaError instanceof DOMException || mediaError instanceof Error) {
    const name = mediaError instanceof DOMException ? mediaError.name : '';
    const message = mediaError.message || '';

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Kamera veya mikrofon izni verilmedi. Tarayıcı adres çubuğundaki kamera simgesinden izin verin.';
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'Kamera veya mikrofon bulunamadı.';
    }

    if (isDeviceInUseError(mediaError)) {
      return 'Kamera veya mikrofon şu an kullanılamıyor. Tek fiziksel kamera varsa aynı anda yalnızca bir uygulama kullanabilir.';
    }
  }

  return mediaError instanceof Error
    ? mediaError.message
    : 'Kamera veya mikrofon açılamadı.';
};

const isDeviceInUseError = (error: unknown): boolean => {
  if (!(error instanceof DOMException || error instanceof Error)) {
    return false;
  }

  const name = error instanceof DOMException ? error.name : '';
  const message = error.message || '';

  return (
    name === 'NotReadableError' ||
    message.includes('Device in use') ||
    message.includes('Could not start video source')
  );
};

export type MediaMode = 'full' | 'audio-only' | 'receive-only';

type MediaAcquisition = {
  stream: MediaStream | null;
  mode: MediaMode;
  notice?: string;
};

const acquireMediaWithFallback = async (
  logAttempt: (message: string) => void,
): Promise<MediaAcquisition> => {
  try {
    const stream = await acquireMediaStream(logAttempt);
    return { stream, mode: 'full' };
  } catch (firstError) {
    if (!isDeviceInUseError(firstError)) {
      throw firstError;
    }

    logAttempt('Kamera meşgul — yalnızca mikrofon deneniyor...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      return {
        stream,
        mode: 'audio-only',
        notice:
          'Kamera kullanımda. Mikrofon açık; doktoru duyabilir ve görebilirsiniz.',
      };
    } catch (audioError) {
      if (!isDeviceInUseError(audioError)) {
        throw audioError;
      }
    }

    logAttempt('İzleme modu: yerel kamera olmadan bağlanılıyor');

    return {
      stream: null,
      mode: 'receive-only',
      notice:
        'Kamera başka uygulamada açık (Chrome’daki doktor görüşmesi dahil). İzleme modunda bağlanıldı — doktoru görebilirsiniz. Kendi kameranız için önce diğer görüşmeyi kapatın.',
    };
  }
};

const MEDIA_CONSTRAINT_ATTEMPTS: MediaStreamConstraints[] = [
  {
    video: {
      facingMode: 'user',
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: true,
  },
  {
    video: { facingMode: 'user' },
    audio: true,
  },
  {
    video: true,
    audio: true,
  },
  {
    video: { facingMode: 'user' },
    audio: false,
  },
  {
    video: true,
    audio: false,
  },
];

const acquireMediaStream = async (
  logAttempt: (message: string) => void,
): Promise<MediaStream> => {
  let lastError: unknown;

  for (let index = 0; index < MEDIA_CONSTRAINT_ATTEMPTS.length; index += 1) {
    const constraints = MEDIA_CONSTRAINT_ATTEMPTS[index];

    try {
      logAttempt(`Medya denemesi ${index + 1}/${MEDIA_CONSTRAINT_ATTEMPTS.length}`);
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (attemptError) {
      lastError = attemptError;
      logAttempt(
        `Medya denemesi ${index + 1} başarısız: ${
          attemptError instanceof Error ? attemptError.message : 'bilinmeyen'
        }`,
      );
    }
  }

  throw lastError;
};

export const useWebRTC = ({
  meetingId,
  userId,
  initiatorId,
  authToken,
}: UseWebRTCOptions) => {
  const isInitiator = userId === initiatorId;
  const roleLabel = isInitiator ? 'DOKTOR' : 'HASTA';
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const videoTransceiverRef = useRef<RTCRtpTransceiver | null>(null);
  const handledSignals = useRef<Set<string>>(new Set());
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const remoteReadyRef = useRef(false);
  const offerSentRef = useRef(false);
  const makingOfferRef = useRef(false);
  const lastPollTime = useRef<string | null>(null);
  const initialSyncDone = useRef(false);
  const isConnectedRef = useRef(false);
  const pollFailures = useRef(0);
  const lastOfferResendAt = useRef(0);
  const localSessionIdRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `session-${Date.now()}`,
  );
  const remoteSessionIdRef = useRef<string | null>(null);
  const autoRestartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const autoRestartAttemptsRef = useRef(0);
  const [isConnected, setIsConnected] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [connectionPhase, setConnectionPhase] =
    useState<ConnectionPhase>('idle');
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [debugLog, setDebugLog] = useState<string[]>([]);
  const [mediaMode, setMediaMode] = useState<MediaMode>('full');
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRemoteScreenSharing, setIsRemoteScreenSharing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState('');
  const isScreenSharingRef = useRef(false);

  const pushDebug = useCallback((message: string) => {
    const line = `${new Date().toLocaleTimeString('tr-TR')} ${message}`;
    console.log(`[WebRTC][${roleLabel}]`, message);
    setDebugLog((prev) => [...prev.slice(-14), line]);
  }, [roleLabel]);

  const releaseAllMedia = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => {
      track.enabled = false;
      track.stop();
    });
    localStreamRef.current = null;

    screenStreamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    screenStreamRef.current = null;
    cameraTrackRef.current = null;
    videoTransceiverRef.current = null;

    remoteStreamRef.current?.getTracks().forEach((track) => {
      track.enabled = false;
      track.stop();
    });
    remoteStreamRef.current = null;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    peerRef.current?.getSenders().forEach((sender) => {
      sender.track?.stop();
    });
    peerRef.current?.close();
    peerRef.current = null;
    isScreenSharingRef.current = false;
    setIsScreenSharing(false);
    setIsRemoteScreenSharing(false);
  }, []);

  const retry = useCallback(() => {
    pushDebug('Tekrar dene — kamera serbest bırakılıyor...');
    releaseAllMedia();
    setError('');
    setIsCameraOn(false);
    setIsScreenSharing(false);
    setIsRemoteScreenSharing(false);
    offerSentRef.current = false;
    window.setTimeout(() => {
      setRetryCount((count) => count + 1);
    }, 800);
  }, [pushDebug, releaseAllMedia]);

  const getVideoTransceiver = useCallback(() => {
    const peer = peerRef.current;
    if (!peer) return null;

    if (
      videoTransceiverRef.current &&
      peer.getTransceivers().includes(videoTransceiverRef.current)
    ) {
      return videoTransceiverRef.current;
    }

    const found = peer.getTransceivers().find(
      (item) =>
        item.sender.track?.kind === 'video' ||
        item.receiver.track?.kind === 'video',
    );

    videoTransceiverRef.current = found || null;
    return videoTransceiverRef.current;
  }, []);

  const applyScreenSenderParams = useCallback(
    async (sender: RTCRtpSender, screenTrack: MediaStreamTrack) => {
      if ('contentHint' in screenTrack) {
        screenTrack.contentHint = 'detail';
      }

      try {
        const parameters = sender.getParameters();
        if (!parameters.encodings || parameters.encodings.length === 0) {
          parameters.encodings = [{}];
        }

        parameters.encodings.forEach((encoding) => {
          encoding.maxBitrate = 2_500_000;
          encoding.maxFramerate = 15;
          encoding.scaleResolutionDownBy = 1;
        });

        await sender.setParameters(parameters);
        pushDebug('Ekran paylaşımı encoder parametreleri güncellendi');
      } catch (paramError) {
        pushDebug(
          `Encoder parametreleri atlandı: ${
            paramError instanceof Error ? paramError.message : 'bilinmeyen'
          }`,
        );
      }
    },
    [pushDebug],
  );

  const renegotiateForScreenShare = useCallback(
    async (reason: string) => {
      const peer = peerRef.current;
      if (!peer) return;

      if (peer.signalingState !== 'stable') {
        pushDebug(`Yeniden müzakere ertelendi (${reason}): ${peer.signalingState}`);
        await sleep(300);
      }

      if (!peerRef.current || peerRef.current.signalingState !== 'stable') {
        pushDebug(`Yeniden müzakere iptal (${reason}): signaling hazır değil`);
        return;
      }

      try {
        makingOfferRef.current = true;
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        await api.sendMeetingSignal(
          authToken,
          meetingId,
          'offer',
          toSessionDescription(offer),
        );
        pushDebug(`Ekran paylaşımı için yeniden teklif gönderildi (${reason})`);
      } catch (renegotiateError) {
        pushDebug(
          `Yeniden müzakere HATASI: ${
            renegotiateError instanceof Error
              ? renegotiateError.message
              : 'bilinmeyen'
          }`,
        );

        if (peer.signalingState === 'have-local-offer') {
          try {
            await peer.setLocalDescription({ type: 'rollback' });
          } catch {
            // ignore
          }
        }
      } finally {
        makingOfferRef.current = false;
      }
    },
    [authToken, meetingId, pushDebug],
  );

  const restoreLocalCameraPreview = useCallback(() => {
    const cameraTrack = cameraTrackRef.current;
    const localStream = localStreamRef.current;

    if (cameraTrack && cameraTrack.readyState === 'live' && localVideoRef.current) {
      if (localStream && !localStream.getVideoTracks().includes(cameraTrack)) {
        localStream.getVideoTracks().forEach((track) => {
          if (track !== cameraTrack) localStream.removeTrack(track);
        });
        localStream.addTrack(cameraTrack);
      }

      localVideoRef.current.srcObject =
        localStream || new MediaStream([cameraTrack]);
      void localVideoRef.current.play().catch(() => undefined);
      return;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, []);

  const notifyScreenShare = useCallback(
    async (active: boolean) => {
      try {
        await api.sendMeetingSignal(authToken, meetingId, 'screen-share', {
          active,
        });
        pushDebug(
          active
            ? 'Ekran paylaşımı sinyali gönderildi (aktif)'
            : 'Ekran paylaşımı sinyali gönderildi (kapalı)',
        );
      } catch (signalError) {
        pushDebug(
          `Ekran paylaşımı sinyali HATASI: ${
            signalError instanceof Error ? signalError.message : 'bilinmeyen'
          }`,
        );
      }
    },
    [authToken, meetingId, pushDebug],
  );

  const markRemoteScreenSharing = useCallback(
    (active: boolean, reason: string) => {
      setIsRemoteScreenSharing((prev) => {
        if (prev === active) return prev;
        pushDebug(
          active
            ? `Uzak ekran paylaşımı açıldı (${reason})`
            : `Uzak ekran paylaşımı kapandı (${reason})`,
        );
        return active;
      });
    },
    [pushDebug],
  );

  const detectRemoteScreenFromTrack = useCallback(
    (track: MediaStreamTrack) => {
      if (track.kind !== 'video' || track.readyState === 'ended') return;

      const settings = track.getSettings() as MediaTrackSettings & {
        displaySurface?: string;
      };
      const label = (track.label || '').toLowerCase();
      const width = settings.width || 0;

      const looksLikeScreen =
        Boolean(settings.displaySurface) ||
        label.includes('screen') ||
        label.includes('window') ||
        label.includes('monitor') ||
        label.includes('tab') ||
        width >= 1600;

      if (looksLikeScreen) {
        markRemoteScreenSharing(true, `track:${track.id.slice(0, 8)}`);
      }
    },
    [markRemoteScreenSharing],
  );

  const stopScreenShare = useCallback(async () => {
    const peer = peerRef.current;
    const transceiver = getVideoTransceiver();
    const cameraTrack = cameraTrackRef.current;

    isScreenSharingRef.current = false;

    screenStreamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    screenStreamRef.current = null;

    if (peer && transceiver) {
      const restoreTrack =
        cameraTrack && cameraTrack.readyState === 'live' ? cameraTrack : null;
      await transceiver.sender.replaceTrack(restoreTrack);
    }

    restoreLocalCameraPreview();
    setIsScreenSharing(false);
    setHasLocalVideo(Boolean(cameraTrack && cameraTrack.readyState === 'live'));
    pushDebug('Ekran paylaşımı durduruldu');

    await notifyScreenShare(false);
    await renegotiateForScreenShare('stop');
  }, [
    getVideoTransceiver,
    notifyScreenShare,
    pushDebug,
    renegotiateForScreenShare,
    restoreLocalCameraPreview,
  ]);

  const attachScreenTrack = useCallback(
    async (screenTrack: MediaStreamTrack, screenStream: MediaStream) => {
      const peer = peerRef.current;
      if (!peer) {
        throw new Error('Peer bağlantısı yok');
      }

      let transceiver = getVideoTransceiver();

      // Kamera yokken bile gönderim için sendrecv hat kullan.
      // Ayrı sendonly m-line bazı tarayıcılarda karşı tarafta görünmüyor.
      if (!transceiver) {
        transceiver = peer.addTransceiver(screenTrack, {
          direction: 'sendrecv',
          streams: [screenStream],
        });
        videoTransceiverRef.current = transceiver;
        pushDebug('Ekran için yeni sendrecv transceiver eklendi');
      } else {
        if (
          transceiver.direction === 'recvonly' ||
          transceiver.direction === 'inactive'
        ) {
          transceiver.direction = 'sendrecv';
          pushDebug('Video transceiver → sendrecv (ekran paylaşımı)');
        }

        const previous = transceiver.sender.track;
        if (
          previous &&
          previous !== screenTrack &&
          previous.readyState === 'live' &&
          !screenStreamRef.current?.getTracks().includes(previous)
        ) {
          cameraTrackRef.current = previous;
        }

        await transceiver.sender.replaceTrack(screenTrack);
        pushDebug('Ekran track replaceTrack ile bağlandı');
      }

      await applyScreenSenderParams(transceiver.sender, screenTrack);
      await renegotiateForScreenShare('start');
    },
    [
      applyScreenSenderParams,
      getVideoTransceiver,
      pushDebug,
      renegotiateForScreenShare,
    ],
  );

  const toggleCamera = useCallback(() => {
    if (isScreenSharing) {
      pushDebug('Kamera: önce ekran paylaşımını durdurun');
      return;
    }

    const videoTrack =
      cameraTrackRef.current || localStreamRef.current?.getVideoTracks()[0];

    if (!videoTrack || videoTrack.readyState === 'ended') {
      pushDebug('Kamera açılamadı — video track yok');
      return;
    }

    const next = !videoTrack.enabled;
    videoTrack.enabled = next;
    setIsCameraOn(next);
    pushDebug(next ? 'Kamera açıldı' : 'Kamera kapatıldı');
  }, [isScreenSharing, pushDebug]);

  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      await stopScreenShare();
      return;
    }

    const peer = peerRef.current;
    if (!peer) {
      pushDebug('Ekran paylaşımı: peer yok');
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 15, max: 30 },
        },
        audio: false,
      });

      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack) {
        screenStream.getTracks().forEach((track) => track.stop());
        throw new Error('Ekran track alınamadı');
      }

      const existingCamera =
        cameraTrackRef.current ||
        localStreamRef.current?.getVideoTracks()[0] ||
        null;
      if (existingCamera && existingCamera.readyState === 'live') {
        cameraTrackRef.current = existingCamera;
      }

      screenStreamRef.current = screenStream;
      screenTrack.onended = () => {
        void stopScreenShare();
      };

      // Karşı taraf object-contain'e geçsin diye sinyali renegotiation'dan önce gönder.
      isScreenSharingRef.current = true;
      await notifyScreenShare(true);

      await attachScreenTrack(screenTrack, screenStream);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
        await localVideoRef.current.play().catch(() => undefined);
      }

      setIsScreenSharing(true);
      setHasLocalVideo(true);
      pushDebug('Ekran paylaşımı başladı');
    } catch (shareError) {
      isScreenSharingRef.current = false;
      const message =
        shareError instanceof Error
          ? shareError.message
          : 'Ekran paylaşımı başlatılamadı';
      pushDebug(`Ekran paylaşımı HATASI: ${message}`);

      if (
        shareError instanceof DOMException &&
        (shareError.name === 'NotAllowedError' ||
          shareError.name === 'AbortError')
      ) {
        return;
      }

      setError(message);
    }
  }, [
    attachScreenTrack,
    isScreenSharing,
    notifyScreenShare,
    pushDebug,
    stopScreenShare,
  ]);

  // Paylaşım sürerken periyodik sinyal — karşı taraf kaçırırsa tekrar yakalasın.
  useEffect(() => {
    if (!isScreenSharing) return;

    const interval = window.setInterval(() => {
      if (isScreenSharingRef.current) {
        void notifyScreenShare(true);
      }
    }, 2000);

    return () => window.clearInterval(interval);
  }, [isScreenSharing, notifyScreenShare]);

  useEffect(() => {
    let isMounted = true;
    let pollInterval: ReturnType<typeof setInterval>;
    let heartbeatInterval: ReturnType<typeof setInterval>;
    let offerRetryInterval: ReturnType<typeof setInterval>;

    pushDebug(
      `Oturum başlıyor | meeting=${meetingId.slice(0, 8)} user=${userId.slice(0, 8)} initiator=${initiatorId.slice(0, 8) || 'YOK'} isInitiator=${isInitiator}`,
    );

    if (!initiatorId) {
      pushDebug('HATA: meeting.doctorId boş — teklif gönderilemez!');
    }

    const markConnected = () => {
      setIsConnected(true);
      isConnectedRef.current = true;
      setConnectionPhase('connected');
      setError('');
      pollFailures.current = 0;
      autoRestartAttemptsRef.current = 0;
    };

    const scheduleFullRestart = (reason: string) => {
      if (!isMounted) return;
      if (autoRestartTimerRef.current) return;

      if (autoRestartAttemptsRef.current >= 5) {
        setConnectionPhase('failed');
        setError(
          'Bağlantı kurulamadı. Tekrar Dene butonuna basın veya sayfayı yenileyin.',
        );
        pushDebug(`Otomatik yeniden bağlanma limiti (${reason})`);
        return;
      }

      autoRestartAttemptsRef.current += 1;
      pushDebug(
        `Otomatik yeniden bağlanma ${autoRestartAttemptsRef.current}/5 (${reason})`,
      );
      setConnectionPhase('negotiating');
      setError('Bağlantı koptu, yeniden bağlanılıyor...');
      isConnectedRef.current = false;
      setIsConnected(false);

      autoRestartTimerRef.current = setTimeout(() => {
        autoRestartTimerRef.current = null;
        if (!isMounted) return;
        releaseAllMedia();
        setRetryCount((count) => count + 1);
      }, 1600);
    };

    const markDisconnected = (reason: string) => {
      if (!isConnectedRef.current) return;
      isConnectedRef.current = false;
      setIsConnected(false);
      setHasRemoteVideo(false);
      offerSentRef.current = false;
      setConnectionPhase('negotiating');
      pushDebug(`Bağlantı düştü: ${reason}`);
    };

    const hasRemoteVideoTrack = () =>
      Boolean(
        remoteStreamRef.current
          ?.getVideoTracks()
          .some((track) => track.readyState !== 'ended'),
      );

    const markRemoteMediaReady = () => {
      markConnected();
      if (hasRemoteVideoTrack()) {
        setHasRemoteVideo(true);
        pushDebug('BAĞLANDI — uzak video track alındı');
      } else {
        pushDebug('BAĞLANDI — uzak ses alındı (video henüz yok)');
      }
    };

    const sendSignal = async (
      signalType: RemoteSignal['signalType'],
      payload:
        | RTCSessionDescriptionInit
        | RTCIceCandidateInit
        | { active: boolean }
        | { sessionId?: string }
        | Record<string, never> = {},
    ) => {
      try {
        await api.sendMeetingSignal(authToken, meetingId, signalType, payload);
        if (signalType !== 'ice') {
          pushDebug(`Sinyal gönderildi: ${signalType}`);
        }
      } catch (signalError) {
        const message =
          signalError instanceof Error
            ? signalError.message
            : 'Sinyal gönderilemedi';
        pushDebug(`Sinyal HATASI (${signalType}): ${message}`);
        throw signalError;
      }
    };

    let playTimer: ReturnType<typeof setTimeout> | null = null;
    let playAttemptId = 0;

    const playRemoteVideo = async (reason: string) => {
      const attemptId = ++playAttemptId;
      const video = remoteVideoRef.current;
      const stream = remoteStreamRef.current;
      if (!video || !stream) return;

      // srcObject'i yalnızca değiştiyse ata — her track'te yeniden yükleme play'i keser.
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }

      video.playsInline = true;
      video.autoplay = true;

      // Kısa bekleme: peş peşe gelen audio/video track yüklemelerinin bitmesini sağla.
      await sleep(80);
      if (!isMounted || attemptId !== playAttemptId) return;

      const tryPlay = async (muted: boolean) => {
        video.muted = muted;
        await video.play();
      };

      try {
        await tryPlay(false);
        if (!isMounted || attemptId !== playAttemptId) return;
        pushDebug(
          `Uzak video oynatılıyor (${reason}, videoTracks=${stream.getVideoTracks().length})`,
        );
      } catch (playError) {
        const reasonText =
          playError instanceof Error ? playError.message : 'bilinmeyen';
        const interrupted =
          playError instanceof DOMException &&
          (playError.name === 'AbortError' ||
            reasonText.includes('interrupted'));

        if (interrupted) {
          pushDebug(`Uzak video play ertelendi (${reason}): ${reasonText}`);
          if (playTimer) clearTimeout(playTimer);
          playTimer = setTimeout(() => {
            void playRemoteVideo('retry-after-interrupt');
          }, 200);
          return;
        }

        pushDebug(`Uzak video autoplay engellendi (${reason}): ${reasonText}`);

        try {
          await tryPlay(true);
          if (!isMounted || attemptId !== playAttemptId) return;
          video.muted = false;
          pushDebug('Uzak video sessiz başlatıldı, ses açıldı');
        } catch (retryError) {
          const retryReason =
            retryError instanceof Error ? retryError.message : 'bilinmeyen';
          const retryInterrupted =
            retryError instanceof DOMException &&
            (retryError.name === 'AbortError' ||
              retryReason.includes('interrupted'));

          if (retryInterrupted) {
            if (playTimer) clearTimeout(playTimer);
            playTimer = setTimeout(() => {
              void playRemoteVideo('retry-muted-interrupt');
            }, 200);
            return;
          }

          pushDebug(`Uzak video play başarısız: ${retryReason}`);
        }
      }
    };

    const schedulePlayRemoteVideo = (reason: string) => {
      if (playTimer) clearTimeout(playTimer);
      playTimer = setTimeout(() => {
        void playRemoteVideo(reason);
      }, 120);
    };

    const attachRemoteTrack = (track: MediaStreamTrack) => {
      track.enabled = true;
      detectRemoteScreenFromTrack(track);

      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }

      // Renegotiation sonrası yeni video gelince eski track kalırsa
      // <video> çoğu zaman ilk track'i göstermeye devam eder.
      if (track.kind === 'video') {
        remoteStreamRef.current.getVideoTracks().forEach((oldTrack) => {
          if (oldTrack.id !== track.id) {
            remoteStreamRef.current?.removeTrack(oldTrack);
            pushDebug(`Eski uzak video track kaldırıldı: ${oldTrack.id.slice(0, 8)}`);
          }
        });
      }

      const alreadyAdded = remoteStreamRef.current
        .getTracks()
        .some((existingTrack) => existingTrack.id === track.id);

      if (!alreadyAdded) {
        remoteStreamRef.current.addTrack(track);
      }

      const videoEl = remoteVideoRef.current;
      if (videoEl) {
        // Video track değişiminde her zaman yeniden bağla.
        const rebound = new MediaStream(remoteStreamRef.current.getTracks());
        remoteStreamRef.current = rebound;
        videoEl.srcObject = rebound;
      }

      markRemoteMediaReady();
      schedulePlayRemoteVideo(`track:${track.kind}`);
    };

    const syncRemoteReceivers = (reason: string) => {
      const peer = peerRef.current;
      if (!peer) return;

      const videoReceivers = peer
        .getReceivers()
        .filter(
          (receiver) =>
            receiver.track &&
            receiver.track.kind === 'video' &&
            receiver.track.readyState !== 'ended',
        );

      pushDebug(
        `Receiver sync (${reason}): videoReceivers=${videoReceivers.length}`,
      );

      // Birden fazla video m-line olursa unmuted / canlı olanı tercih et.
      const preferred =
        videoReceivers.find((receiver) => receiver.track && !receiver.track.muted) ||
        videoReceivers[videoReceivers.length - 1];

      if (preferred?.track) {
        attachRemoteTrack(preferred.track);
      }

      peer
        .getReceivers()
        .filter(
          (receiver) =>
            receiver.track &&
            receiver.track.kind === 'audio' &&
            receiver.track.readyState !== 'ended',
        )
        .forEach((receiver) => {
          if (receiver.track) attachRemoteTrack(receiver.track);
        });
    };

    const flushPendingCandidates = async () => {
      const peer = peerRef.current;
      if (!peer?.remoteDescription) return;

      const queued = [...pendingCandidates.current];
      pendingCandidates.current = [];

      pushDebug(`Bekleyen ICE adayları ekleniyor: ${queued.length}`);

      for (const candidate of queued) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore duplicate or late ICE candidates.
        }
      }
    };

    const createAndSendOffer = async (
      reason: string,
      forceResend = false,
      options: { iceRestart?: boolean; allowWhenConnected?: boolean } = {},
    ) => {
      const peer = peerRef.current;

      if (!peer) {
        pushDebug(`Teklif atlandı (${reason}): peer yok`);
        return;
      }

      if (!isInitiator) {
        pushDebug(`Teklif atlandı (${reason}): initiator değil`);
        return;
      }

      if (makingOfferRef.current) {
        pushDebug(`Teklif atlandı (${reason}): zaten oluşturuluyor`);
        return;
      }

      const iceOk = ['connected', 'completed'].includes(peer.iceConnectionState);
      const connOk = peer.connectionState === 'connected';
      const trulyHealthy = isConnectedRef.current && iceOk && connOk;

      if (trulyHealthy && !options.allowWhenConnected && !options.iceRestart) {
        pushDebug(`Teklif atlandı (${reason}): bağlantı sağlıklı`);
        return;
      }

      if (options.allowWhenConnected || options.iceRestart) {
        isConnectedRef.current = false;
        offerSentRef.current = false;
      }

      if (
        peer.signalingState === 'have-local-offer' &&
        peer.localDescription &&
        !options.iceRestart
      ) {
        const now = Date.now();
        if (!forceResend && now - lastOfferResendAt.current < 8000) {
          return;
        }

        try {
          makingOfferRef.current = true;
          setConnectionPhase('negotiating');
          await sendSignal('offer', toSessionDescription(peer.localDescription));
          offerSentRef.current = true;
          lastOfferResendAt.current = now;
          setError('');
          pushDebug(`Mevcut teklif yeniden gönderildi (${reason})`);
        } catch (resendError) {
          setConnectionPhase('failed');
          setError(
            resendError instanceof Error
              ? resendError.message
              : 'Görüşme teklifi gönderilemedi.',
          );
        } finally {
          makingOfferRef.current = false;
        }

        return;
      }

      if (
        !options.iceRestart &&
        (offerSentRef.current || peer.signalingState !== 'stable')
      ) {
        if (peer.signalingState === 'have-local-offer' && forceResend) {
          // fall through handled above
        } else if (peer.signalingState !== 'stable') {
          pushDebug(
            `Teklif atlandı (${reason}): offerSent=${offerSentRef.current} signaling=${peer.signalingState}`,
          );
          return;
        } else if (offerSentRef.current && !forceResend) {
          pushDebug(`Teklif atlandı (${reason}): offerSent`);
          return;
        }
      }

      if (peer.signalingState === 'have-local-offer' && options.iceRestart) {
        try {
          await peer.setLocalDescription({ type: 'rollback' });
          pushDebug('Yeniden bağlanma için rollback');
        } catch {
          pushDebug('Yeniden bağlanma rollback yok — devam');
        }
      }

      if (peer.signalingState !== 'stable' && peer.signalingState !== 'have-local-offer') {
        pushDebug(`Teklif atlandı (${reason}): signaling=${peer.signalingState}`);
        return;
      }

      try {
        makingOfferRef.current = true;
        setConnectionPhase('negotiating');
        pushDebug(
          `Yeni teklif oluşturuluyor (${reason}${options.iceRestart ? ', iceRestart' : ''})`,
        );

        const offer = await peer.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
          iceRestart: Boolean(options.iceRestart),
        });

        await peer.setLocalDescription(offer);
        await sendSignal('offer', toSessionDescription(offer));
        offerSentRef.current = true;
        lastOfferResendAt.current = Date.now();
        setError('');
        pushDebug('Yeni teklif gönderildi');
      } catch (offerError) {
        offerSentRef.current = false;

        const currentPeer = peerRef.current;

        if (currentPeer?.signalingState === 'have-local-offer') {
          try {
            await currentPeer.setLocalDescription({ type: 'rollback' });
            pushDebug('Teklif rollback yapıldı');
          } catch {
            pushDebug('Rollback desteklenmiyor');
          }
        }

        setConnectionPhase('failed');
        setError(
          offerError instanceof Error
            ? offerError.message
            : 'Görüşme teklifi oluşturulamadı.',
        );
        pushDebug(
          `Teklif HATASI: ${offerError instanceof Error ? offerError.message : 'bilinmeyen'}`,
        );
      } finally {
        makingOfferRef.current = false;
      }
    };

    const handleRemoteSignal = async (signal: RemoteSignal) => {
      if (handledSignals.current.has(signal.id)) return;
      handledSignals.current.add(signal.id);

      if (signal.signalType === 'screen-share') {
        const active = Boolean(
          (signal.payload as { active?: boolean }).active,
        );
        markRemoteScreenSharing(
          active,
          active ? 'sinyal:aktif' : 'sinyal:kapalı',
        );
        return;
      }

      const peer = peerRef.current;
      if (!peer) return;

      if (signal.signalType === 'ready') {
        const incomingSessionId = (
          signal.payload as { sessionId?: string }
        ).sessionId;
        const sessionChanged = Boolean(
          incomingSessionId &&
            incomingSessionId !== remoteSessionIdRef.current,
        );

        if (incomingSessionId) {
          remoteSessionIdRef.current = incomingSessionId;
        }

        remoteReadyRef.current = true;
        pushDebug(
          `Karşı taraf hazır (ready)${sessionChanged ? ' — yeni oturum' : ''}`,
        );

        const peer = peerRef.current;
        const peerDead =
          !peer ||
          ['failed', 'disconnected', 'closed'].includes(peer.connectionState) ||
          ['failed', 'disconnected', 'closed'].includes(
            peer.iceConnectionState,
          );
        const peerHealthy =
          peer &&
          peer.connectionState === 'connected' &&
          ['connected', 'completed'].includes(peer.iceConnectionState);

        if (!peerHealthy) {
          setConnectionPhase(isInitiator ? 'negotiating' : 'waiting');
        }

        if (isInitiator) {
          if (peerDead) {
            scheduleFullRestart('karşı taraf ready + peer ölü');
            return;
          }

          // Yeni tarayıcı oturumu (sayfa yenileme / elektrik dönüşü)
          if (sessionChanged) {
            await createAndSendOffer('yeniden bağlanma', true, {
              iceRestart: true,
              allowWhenConnected: true,
            });
            return;
          }

          if (!peerHealthy) {
            await createAndSendOffer('bağlantı zayıf — ready', true, {
              iceRestart: true,
              allowWhenConnected: true,
            });
            return;
          }

          if (!isConnectedRef.current) {
            await createAndSendOffer('karşı taraf ready', true);
          }
          // Sağlıklı bağlantıda aynı oturum heartbeat'i yok sayılır.
        } else if (sessionChanged || peerDead) {
          // Hasta tarafı: doktor yeni oturumla geldiyse yeni teklif bekle
          offerSentRef.current = false;
          isConnectedRef.current = false;
          setIsConnected(false);
          setHasRemoteVideo(false);
          setConnectionPhase('waiting');
          pushDebug('Doktor yeniden bağlandı — yeni teklif bekleniyor');
        }

        return;
      }

      if (signal.signalType === 'offer') {
        pushDebug('Uzak teklif (offer) alındı');

        // İlk bağlantıda yalnızca doktor (initiator) offer üretir.
        // Hastanın/eski oturumun offer'ları glare + peer failed yapıyordu.
        if (isInitiator && !isConnectedRef.current) {
          pushDebug('Initiator: bağlantı kurulmadan uzak offer yok sayıldı');
          return;
        }

        if (makingOfferRef.current && !isConnectedRef.current) {
          pushDebug('Offer atlandı: henüz bağlı değilken teklif oluşturuluyor');
          return;
        }

        if (peer.signalingState === 'have-local-offer') {
          // Perfect Negotiation: initiator (impolite) uzak offer'ı yok sayar.
          // Non-initiator (polite) rollback yapıp uzak offer'ı kabul eder.
          if (isInitiator) {
            pushDebug('Glare: initiator uzak offer yok sayıldı');
            return;
          }

          try {
            await peer.setLocalDescription({ type: 'rollback' });
            pushDebug('Glare: polite rollback, offer işlenecek');
          } catch {
            pushDebug('Glare: rollback desteklenmiyor — uzak offer yok sayıldı');
            return;
          }
        }

        if (peer.signalingState !== 'stable') {
          pushDebug(`Offer atlandı: signaling=${peer.signalingState}`);
          return;
        }

        makingOfferRef.current = false;
        setConnectionPhase('negotiating');

        await peer.setRemoteDescription(
          new RTCSessionDescription(signal.payload as RTCSessionDescriptionInit),
        );
        await flushPendingCandidates();

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await sendSignal('answer', toSessionDescription(answer));
        pushDebug('Cevap (answer) gönderildi');
        setError('');
        syncRemoteReceivers('after-answer');
        schedulePlayRemoteVideo('after-answer');
        return;
      }

      if (signal.signalType === 'answer') {
        pushDebug('Uzak cevap (answer) alındı');

        if (peer.signalingState !== 'have-local-offer') {
          pushDebug(`Answer atlandı: signaling=${peer.signalingState}`);
          return;
        }

        await peer.setRemoteDescription(
          new RTCSessionDescription(signal.payload as RTCSessionDescriptionInit),
        );
        await flushPendingCandidates();
        pushDebug('Uzak cevap işlendi — ICE devam ediyor');
        setError('');
        syncRemoteReceivers('after-remote-answer');
        schedulePlayRemoteVideo('after-remote-answer');
        return;
      }

      if (signal.signalType === 'ice') {
        const candidate = signal.payload as RTCIceCandidateInit;

        if (!peer.remoteDescription) {
          pendingCandidates.current.push(candidate);
          pushDebug(`ICE kuyruğa alındı (toplam ${pendingCandidates.current.length})`);
          return;
        }

        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          pushDebug('ICE adayı eklenemedi (yok sayıldı)');
        }
      }
    };

    const pollSignals = async () => {
      try {
        const { signals } = await api.getMeetingSignals(
          authToken,
          meetingId,
          initialSyncDone.current ? lastPollTime.current || undefined : undefined,
        );

        initialSyncDone.current = true;
        pollFailures.current = 0;

        if (!isConnectedRef.current) {
          setConnectionPhase(remoteReadyRef.current ? 'negotiating' : 'waiting');
        }

        if (signals.length > 0) {
          lastPollTime.current = signals[signals.length - 1].createdAt;
        } else if (!lastPollTime.current) {
          lastPollTime.current = new Date().toISOString();
        }

        const summary = signals.reduce<Record<string, number>>((acc, signal) => {
          acc[signal.signalType] = (acc[signal.signalType] || 0) + 1;
          return acc;
        }, {});

        if (signals.length > 0) {
          pushDebug(
            `Poll: ${signals.length} yeni sinyal ${JSON.stringify(summary)}`,
          );
        }

        const latestOffer = [...signals]
          .reverse()
          .find((signal) => signal.signalType === 'offer');
        const latestAnswer = [...signals]
          .reverse()
          .find((signal) => signal.signalType === 'answer');
        const readySignals = signals.filter((signal) => signal.signalType === 'ready');
        const iceSignals = signals.filter((signal) => signal.signalType === 'ice');
        const screenShareSignals = signals.filter(
          (signal) => signal.signalType === 'screen-share',
        );

        for (const signal of readySignals) {
          try {
            await handleRemoteSignal(signal);
          } catch (readyError) {
            pushDebug(
              `Ready işleme hatası: ${readyError instanceof Error ? readyError.message : 'bilinmeyen'}`,
            );
          }
        }

        for (const signal of screenShareSignals) {
          try {
            await handleRemoteSignal(signal);
          } catch {
            // Ignore screen-share signal errors.
          }
        }

        if (latestOffer) {
          try {
            await handleRemoteSignal(latestOffer);
          } catch (offerError) {
            pushDebug(
              `Offer işleme hatası: ${offerError instanceof Error ? offerError.message : 'bilinmeyen'}`,
            );
          }
        }

        if (latestAnswer) {
          try {
            await handleRemoteSignal(latestAnswer);
          } catch (answerError) {
            pushDebug(
              `Answer işleme hatası: ${answerError instanceof Error ? answerError.message : 'bilinmeyen'}`,
            );
          }
        }

        for (const signal of iceSignals) {
          try {
            await handleRemoteSignal(signal);
          } catch {
            // Ignore invalid ICE candidates.
          }
        }

        if (isInitiator && !isConnectedRef.current && !offerSentRef.current) {
          await createAndSendOffer('poll');
        }
      } catch (pollError) {
        if (!isMounted) return;

        pollFailures.current += 1;
        const message =
          pollError instanceof Error
            ? pollError.message
            : 'Görüşme sinyalleri alınamadı.';

        pushDebug(`Poll HATASI (${pollFailures.current}/3): ${message}`);

        if (pollFailures.current >= 3) {
          setConnectionPhase('failed');
          setError(message);
        }
      }
    };

    const sendHeartbeat = async () => {
      if (!isMounted) return;

      try {
        await sendSignal('ready', { sessionId: localSessionIdRef.current });
      } catch (heartbeatError) {
        pushDebug(
          `Heartbeat HATASI: ${heartbeatError instanceof Error ? heartbeatError.message : 'bilinmeyen'}`,
        );
      }
    };

    const start = async () => {
      setError('');
      setConnectionPhase('waiting');
      pollFailures.current = 0;
      localSessionIdRef.current =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `session-${Date.now()}`;
      pushDebug(
        `Kamera/mikrofon isteniyor... (session=${localSessionIdRef.current.slice(0, 8)})`,
      );

      try {
        releaseAllMedia();
        await sleep(retryCount > 0 ? 900 : 350);

        const media = await acquireMediaWithFallback(pushDebug);
        const { stream, mode, notice } = media;

        if (!isMounted) {
          stream?.getTracks().forEach((track) => track.stop());
          return;
        }

        setMediaMode(mode);
        setHasLocalVideo(Boolean(stream?.getVideoTracks().length));
        setMediaNotice(notice || '');

        if (notice) {
          pushDebug(notice);
        }

        if (stream) {
          pushDebug(
            `Medya alındı (${mode}): video=${stream.getVideoTracks().length} audio=${stream.getAudioTracks().length}`,
          );
          localStreamRef.current = stream;
          const hasVideo = stream.getVideoTracks().length > 0;
          const cameraTrack = stream.getVideoTracks()[0] || null;
          cameraTrackRef.current = cameraTrack;
          setHasLocalVideo(hasVideo);
          setIsCameraOn(hasVideo);

          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
            await localVideoRef.current.play().catch(() => undefined);
          }
        } else {
          pushDebug(`Medya yok (${mode}) — yalnızca uzak görüntü alınacak`);
          cameraTrackRef.current = null;
          setHasLocalVideo(false);
          setIsCameraOn(false);
        }

        const peer = new RTCPeerConnection({
          iceServers: ICE_SERVERS,
          iceCandidatePoolSize: 10,
        });

        peerRef.current = peer;

        if (stream) {
          stream.getTracks().forEach((track) => {
            const sender = peer.addTrack(track, stream);
            if (track.kind === 'video') {
              videoTransceiverRef.current =
                peer.getTransceivers().find((item) => item.sender === sender) ||
                null;
            }
          });

          // Kamera yoksa bile sendrecv bırak — sonra ekran paylaşımı replaceTrack ile gider.
          if (stream.getVideoTracks().length === 0) {
            videoTransceiverRef.current = peer.addTransceiver('video', {
              direction: 'sendrecv',
            });
            pushDebug(
              'Audio-only: sendrecv video transceiver eklendi (ekran paylaşımı için)',
            );
          }
        } else {
          videoTransceiverRef.current = peer.addTransceiver('video', {
            direction: 'sendrecv',
          });
          peer.addTransceiver('audio', { direction: 'recvonly' });
          pushDebug(
            'Sendrecv video + recvonly audio transceiver eklendi (izleme modu)',
          );
        }

        peer.ontrack = (event) => {
          const { track } = event;
          pushDebug(
            `ontrack: kind=${track.kind} readyState=${track.readyState} muted=${track.muted} streams=${event.streams.length}`,
          );

          attachRemoteTrack(track);

          track.onunmute = () => {
            pushDebug(`Track unmute: ${track.kind}`);
            markRemoteMediaReady();
            schedulePlayRemoteVideo(`unmute:${track.kind}`);
          };

          track.onmute = () => {
            pushDebug(`Track mute: ${track.kind}`);
          };

          track.onended = () => {
            pushDebug(`Track ended: ${track.kind}`);
          };
        };

        peer.onicecandidate = (event) => {
          if (event.candidate) {
            void sendSignal('ice', toIcePayload(event.candidate));
          } else {
            pushDebug('ICE toplama tamamlandı (null candidate)');
          }
        };

        peer.oniceconnectionstatechange = () => {
          pushDebug(`ICE durumu: ${peer.iceConnectionState}`);

          if (['connected', 'completed'].includes(peer.iceConnectionState)) {
            markRemoteMediaReady();
            schedulePlayRemoteVideo(`ice:${peer.iceConnectionState}`);
          }

          if (peer.iceConnectionState === 'disconnected') {
            markDisconnected('ice-disconnected');
            setError('Bağlantı zayıfladı, yeniden bağlanmaya çalışılıyor...');
          }

          if (peer.iceConnectionState === 'failed') {
            markDisconnected('ice-failed');
            void (async () => {
              if (isInitiator) {
                pushDebug('ICE failed — iceRestart teklifi');
                await createAndSendOffer('ice-failed', true, {
                  iceRestart: true,
                  allowWhenConnected: true,
                });
                window.setTimeout(() => {
                  if (
                    isMounted &&
                    peerRef.current?.iceConnectionState === 'failed'
                  ) {
                    scheduleFullRestart('ice-failed-timeout');
                  }
                }, 4000);
              } else {
                scheduleFullRestart('ice-failed');
              }
            })();
          }
        };

        peer.onconnectionstatechange = () => {
          pushDebug(
            `Peer durumu: ${peer.connectionState} | signaling=${peer.signalingState}`,
          );

          if (peer.connectionState === 'connected') {
            markRemoteMediaReady();
            schedulePlayRemoteVideo('peer-connected');
          }

          if (peer.connectionState === 'disconnected') {
            markDisconnected('peer-disconnected');
          }

          if (peer.connectionState === 'failed') {
            markDisconnected('peer-failed');
            scheduleFullRestart('peer-failed');
          }
        };

        peer.onsignalingstatechange = () => {
          pushDebug(`Signaling durumu: ${peer.signalingState}`);
        };

        try {
          await api.clearMeetingSignals(authToken, meetingId);
          pushDebug('Eski sinyaller temizlendi');
        } catch (clearError) {
          pushDebug(
            `Sinyal temizleme atlandı: ${clearError instanceof Error ? clearError.message : 'bilinmeyen'}`,
          );
        }

        // clear'den sonra timestamp koy — önceki oturumun cev/tekliflerini işleme.
        lastPollTime.current = new Date().toISOString();
        initialSyncDone.current = true;

        await sendSignal('ready', { sessionId: localSessionIdRef.current });
        pollInterval = setInterval(pollSignals, 500);
        heartbeatInterval = setInterval(sendHeartbeat, 3000);
        offerRetryInterval = setInterval(() => {
          if (
            isInitiator &&
            (!isConnectedRef.current ||
              peerRef.current?.iceConnectionState === 'disconnected' ||
              peerRef.current?.iceConnectionState === 'failed')
          ) {
            void createAndSendOffer('periyodik yeniden deneme', true, {
              iceRestart: true,
              allowWhenConnected: true,
            });
          }
        }, 8000);

        if (isInitiator) {
          await createAndSendOffer('ilk bağlantı');
        }

        await pollSignals();
      } catch (startError) {
        if (!isMounted) return;

        setConnectionPhase('failed');
        const message = getMediaErrorMessage(startError);
        setError(message);
        pushDebug(`Başlatma HATASI: ${message}`);
        releaseAllMedia();
      }
    };

    void start();

    return () => {
      pushDebug('Bağlantı kapatılıyor (cleanup)');
      isMounted = false;
      if (playTimer) clearTimeout(playTimer);
      if (autoRestartTimerRef.current) {
        clearTimeout(autoRestartTimerRef.current);
        autoRestartTimerRef.current = null;
      }
      clearInterval(pollInterval);
      clearInterval(heartbeatInterval);
      clearInterval(offerRetryInterval);
      releaseAllMedia();
      pendingCandidates.current = [];
      handledSignals.current.clear();
      remoteReadyRef.current = false;
      offerSentRef.current = false;
      makingOfferRef.current = false;
      isConnectedRef.current = false;
      lastPollTime.current = null;
      initialSyncDone.current = false;
      pollFailures.current = 0;
      lastOfferResendAt.current = 0;
      setIsConnected(false);
      setHasRemoteVideo(false);
      setConnectionPhase('idle');
      setMediaMode('full');
      setHasLocalVideo(false);
      setIsCameraOn(false);
      setIsScreenSharing(false);
      setIsRemoteScreenSharing(false);
      setMediaNotice('');
    };
  }, [
    authToken,
    detectRemoteScreenFromTrack,
    initiatorId,
    isInitiator,
    markRemoteScreenSharing,
    meetingId,
    pushDebug,
    releaseAllMedia,
    retryCount,
    roleLabel,
    userId,
  ]);

  return {
    localVideoRef,
    remoteVideoRef,
    isConnected,
    hasRemoteVideo,
    connectionPhase,
    error,
    retry,
    isInitiator,
    debugLog,
    roleLabel,
    mediaMode,
    hasLocalVideo,
    isCameraOn,
    toggleCamera,
    isScreenSharing,
    isRemoteScreenSharing,
    toggleScreenShare,
    mediaNotice,
  };
};
