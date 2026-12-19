import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';

import { HotspotPulse } from '../../../components/HotspotPulse';
import type { Hotspot } from '../../../data/scenarios';

const CAMERA_SETTLE_MS = 950;
const MIN_CAMERA_SCALE = 1.08;
const MAX_CAMERA_SCALE = 1.48;

interface ActiveTarget {
  x: number;
  y: number;
  hotspotId: string;
}

interface SceneListeningHeroProps {
  coverImage: any; onCoverLoad: (event: any) => void;
  topViewHeight: number; imageWidth: number; imageHeight: number;
  screenWidth: number; insetsTop: number; hotspots: Hotspot[];
  activeTarget?: ActiveTarget; sceneFinished: boolean;
  progressPct: number; rtl: boolean;
  onSelectHotspot: (index: number) => void; onClose: () => void;
}

function computeCamera(
  target: { x: number; y: number }, screenWidth: number, topViewHeight: number,
  imageWidth: number, imageHeight: number
) {
  const safeW = Math.max(1, screenWidth);
  const safeH = Math.max(1, topViewHeight);
  const offsetX = (safeW - imageWidth) / 2 + target.x * imageWidth - safeW / 2;
  const offsetY = (safeH - imageHeight) / 2 + target.y * imageHeight - safeH / 2;

  const requiredScale = (offset: number, dim: number) => {
    const ratio = Math.min(Math.abs(offset) / (dim / 2), 0.96);
    return 1 / (1 - ratio);
  };

  const scale = Math.min(
    MAX_CAMERA_SCALE,
    Math.max(MIN_CAMERA_SCALE, requiredScale(offsetX, safeW), requiredScale(offsetY, safeH))
  );
  const maxPanX = (safeW / 2) * (1 - 1 / scale);
  const maxPanY = (safeH / 2) * (1 - 1 / scale);

  return {
    scale, panX: Math.max(-maxPanX, Math.min(maxPanX, -offsetX)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, -offsetY)), offsetX, offsetY,
  };
}

export const SceneListeningHero: React.FC<SceneListeningHeroProps> = ({
  coverImage, onCoverLoad, topViewHeight, imageWidth, imageHeight,
  screenWidth, insetsTop, hotspots, activeTarget, sceneFinished,
  progressPct, rtl, onSelectHotspot, onClose,
}) => {
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const panXAnim = useRef(new Animated.Value(0)).current;
  const panYAnim = useRef(new Animated.Value(0)).current;
  const lastZoomedHotspotRef = useRef<string | null>(null);

  const safeH = Math.max(210, Math.round(topViewHeight || 245));
  const safeImgW = imageWidth > 0 ? imageWidth : screenWidth;
  const safeImgH = imageHeight > 0 ? imageHeight : safeH;

  const anchor = useMemo(() => {
    if (!activeTarget) return null;
    const { scale, panX, panY, offsetX, offsetY } = computeCamera(
      activeTarget, screenWidth, safeH, safeImgW, safeImgH
    );
    return {
      x: screenWidth / 2 + scale * (offsetX + panX),
      y: safeH / 2 + scale * (offsetY + panY),
    };
  }, [activeTarget, screenWidth, safeH, safeImgW, safeImgH]);

  useEffect(() => {
    const zoomOut = () =>
      Animated.parallel([
        Animated.timing(zoomAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(panXAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(panYAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]);

    if (sceneFinished || !activeTarget) {
      lastZoomedHotspotRef.current = null;
      zoomOut().start();
      return;
    }

    if (lastZoomedHotspotRef.current === activeTarget.hotspotId) return;
    lastZoomedHotspotRef.current = activeTarget.hotspotId;

    const { scale, panX, panY } = computeCamera(
      activeTarget, screenWidth, safeH, safeImgW, safeImgH
    );
    Animated.sequence([
      zoomOut(),
      Animated.parallel([
        Animated.timing(zoomAnim, { toValue: scale, duration: 520, useNativeDriver: true }),
        Animated.timing(panXAnim, { toValue: panX, duration: 520, useNativeDriver: true }),
        Animated.timing(panYAnim, { toValue: panY, duration: 520, useNativeDriver: true }),
      ]),
    ]).start();
  }, [activeTarget, sceneFinished, screenWidth, safeH, safeImgW, safeImgH, zoomAnim, panXAnim, panYAnim]);

  const cameraZoomedIn = !!activeTarget && !sceneFinished;

  return (
    <View style={[styles.hero, { height: safeH }]}>
      <Animated.View
        style={[
          styles.cameraLayer,
          {
            width: safeImgW,
            height: safeImgH,
            left: (screenWidth - safeImgW) / 2,
            top: (safeH - safeImgH) / 2,
            transform: [{ scale: zoomAnim }, { translateX: panXAnim }, { translateY: panYAnim }],
          },
        ]}
      >
        <Image source={coverImage} onLoad={onCoverLoad} style={styles.heroImage} resizeMode="contain" />

        {hotspots.map((hs, idx) => {
          if (typeof hs.x !== 'number' || typeof hs.y !== 'number') return null;
          const isActive = activeTarget?.hotspotId === hs.id;
          return (
            <TouchableOpacity
              key={hs.id || idx}
              activeOpacity={0.8}
              onPress={() => onSelectHotspot(idx)}
              style={[styles.pinHit, { left: hs.x * safeImgW - 14, top: hs.y * safeImgH - 14 }]}
            >
              <View style={[styles.pinHalo, isActive && styles.pinHaloActive]}>
                <View style={[styles.pinDot, isActive && styles.pinDotActive]} />
              </View>
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {cameraZoomedIn && anchor && activeTarget && (
        <HotspotPulse
          key={activeTarget.hotspotId}
          x={anchor.x}
          y={anchor.y}
          appearDelayMs={CAMERA_SETTLE_MS}
        />
      )}

      <TouchableOpacity
        style={[styles.closeBtn, { top: insetsTop + 10 }]}
        onPress={onClose}
        activeOpacity={0.85}
      >
        <X size={20} color="#181615" />
      </TouchableOpacity>

      <View style={[styles.progressTrack, rtl && styles.rowReverse]}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  hero: { width: '100%', backgroundColor: '#1C1917', position: 'relative', overflow: 'hidden' },
  cameraLayer: { position: 'absolute' },
  heroImage: { width: '100%', height: '100%' },
  pinHit: { position: 'absolute', width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  pinHalo: {
    width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(24,22,21,0.42)',
    borderWidth: 1.8, borderColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center',
  },
  pinHaloActive: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(242,78,30,0.32)', borderColor: '#FFFFFF' },
  pinDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#FFFFFF' },
  pinDotActive: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: '#F24E1E' },
  closeBtn: {
    position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000000', shadowOpacity: 0.14, shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 }, elevation: 4, zIndex: 20,
  },
  progressTrack: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: 3.5,
    backgroundColor: 'rgba(255,255,255,0.28)', flexDirection: 'row', zIndex: 20,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  progressFill: { height: '100%', backgroundColor: '#F24E1E' },
});
