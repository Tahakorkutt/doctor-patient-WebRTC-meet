'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { api } from '@/lib/api';
import { MeetingMessage } from '@/lib/meeting-types';

export const useMeetingChat = (
  meetingId: string,
  senderName: string,
  authToken: string | null,
) => {
  const [messages, setMessages] = useState<MeetingMessage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const lastTimestamp = useRef<string | null>(null);

  const loadMessages = useCallback(async () => {
    if (!authToken) return;

    try {
      const { messages: incoming } = await api.getMeetingMessages(
        authToken,
        meetingId,
        lastTimestamp.current || undefined,
      );

      if (incoming.length > 0) {
        lastTimestamp.current = incoming[incoming.length - 1].createdAt;
        setMessages((prev) => {
          const ids = new Set(prev.map((message) => message.id));
          const merged = [...prev];

          for (const message of incoming) {
            if (!ids.has(message.id)) merged.push(message);
          }

          return merged;
        });
      }
    } catch {
      // Polling errors are ignored to keep the room usable.
    }
  }, [authToken, meetingId]);

  useEffect(() => {
    if (!authToken) return;

    loadMessages();
    const interval = setInterval(loadMessages, 2000);
    return () => clearInterval(interval);
  }, [authToken, loadMessages]);

  const sendMessage = async (content: string) => {
    if (!authToken || !content.trim()) return;

    const { message } = await api.sendMeetingMessage(
      authToken,
      meetingId,
      content.trim(),
      senderName,
    );

    setMessages((prev) => [...prev, message]);
    lastTimestamp.current = message.createdAt;
  };

  const sendFile = async (file: File, content = '') => {
    if (!authToken || !file) {
      console.log('[ChatFile] sendFile iptal', {
        hasToken: Boolean(authToken),
        hasFile: Boolean(file),
      });
      return;
    }

    setIsUploading(true);
    console.log('[ChatFile] API isteği gönderiliyor', {
      meetingId,
      senderName,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });

    try {
      const { message } = await api.sendMeetingFile(
        authToken,
        meetingId,
        file,
        senderName,
        content,
      );

      console.log('[ChatFile] API yanıtı', message);

      setMessages((prev) => {
        if (prev.some((item) => item.id === message.id)) return prev;
        return [...prev, message];
      });
      lastTimestamp.current = message.createdAt;
    } catch (error) {
      console.log('[ChatFile] API hata', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  return { messages, sendMessage, sendFile, isUploading };
};
