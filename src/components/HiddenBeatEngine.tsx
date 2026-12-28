import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { BEAT_ENGINE_HTML } from '../engine/beatEngineHtml';
import { BeatProject } from '../types/studio';

export interface StepTelemetry {
  step: number;
  bar: number;
  absBar?: number;
  totalBars?: number;
  sectionName?: string;
  elapsedSec?: number;
  totalSec?: number;
  energy?: number;
}

export interface BeatEngineHandle {
  play: (project: BeatProject) => void;
  stop: () => void;
  seekToBar: (bar: number) => void;
  updateProject: (project: BeatProject) => void;
  triggerDrum: (drum: 'kick' | 'rim' | 'hat' | 'shaker' | 'log') => void;
  triggerNote: (midi: number) => void;
}

interface Props {
  onStep?: (step: number, bar: number, telemetry?: StepTelemetry) => void;
}

export const HiddenBeatEngine = forwardRef<BeatEngineHandle, Props>(({ onStep }, ref) => {
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<any>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onWinMsg = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data?.type === 'STEP' && onStep) {
          onStep(data.step, data.bar, data);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('message', onWinMsg);
    return () => window.removeEventListener('message', onWinMsg);
  }, [onStep]);

  const send = (payload: object) => {
    const json = JSON.stringify(payload);
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(json, '*');
      return;
    }
    webViewRef.current?.injectJavaScript(
      `window.postMessage(${JSON.stringify(json)}, '*'); true;`
    );
  };

  useImperativeHandle(ref, () => ({
    play: (project) => send({ type: 'PLAY', project }),
    stop: () => send({ type: 'STOP' }),
    seekToBar: (bar) => send({ type: 'SEEK', bar }),
    updateProject: (project) => send({ type: 'UPDATE_PROJECT', project }),
    triggerDrum: (drum) => send({ type: 'TRIGGER_DRUM', drum }),
    triggerNote: (midi) => send({ type: 'TRIGGER_NOTE', midi }),
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'STEP' && onStep) {
        onStep(data.step, data.bar, data);
      }
    } catch {
      // ignore non-JSON messages
    }
  };

  if (Platform.OS === 'web') {
    const webHtml = BEAT_ENGINE_HTML.replace(
      'window.ReactNativeWebView.postMessage',
      'window.parent.postMessage'
    ).replace('if (window.ReactNativeWebView)', 'if (window.parent)');
    return (
      <View style={styles.hidden} pointerEvents="none">
        {React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: webHtml,
          style: { width: 1, height: 1, border: 0 },
          allow: 'autoplay',
        })}
      </View>
    );
  }

  const WebViewAny = WebView as any;

  return (
    <View style={styles.hidden} pointerEvents="none">
      <WebViewAny
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: BEAT_ENGINE_HTML }}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        onMessage={handleMessage}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  hidden: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
    left: -100,
    top: -100,
  },
});
