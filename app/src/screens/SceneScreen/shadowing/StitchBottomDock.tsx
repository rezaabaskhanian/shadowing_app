import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronRight, Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react-native';

import { stitchStyles } from './StitchShadowingStyles';

interface StitchBottomDockProps {
  insetsBottom: number;
  isKaraoke: boolean;
  playing: boolean;
  recording: boolean;
  onReplay: () => void;
  onToggleRecord: () => void;
  onNext: () => void;
}

export const StitchBottomDock: React.FC<StitchBottomDockProps> = ({
  insetsBottom,
  isKaraoke,
  playing,
  recording,
  onReplay,
  onToggleRecord,
  onNext,
}) => (
  <View style={[stitchStyles.bottomDock, { paddingBottom: Math.max(insetsBottom, 16) + 8 }]}>
    <View style={stitchStyles.controlsRow}>
      <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={onReplay} activeOpacity={0.8}>
        <RotateCcw size={20} color="#181615" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          stitchStyles.mainActionCircle,
          !isKaraoke && recording && stitchStyles.mainActionCircleRecording,
        ]}
        onPress={isKaraoke ? onReplay : onToggleRecord}
        activeOpacity={0.88}
      >
        {isKaraoke ? (
          playing ? (
            <Volume2 size={28} color="#FFFFFF" />
          ) : (
            <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
          )
        ) : recording ? (
          <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Mic size={30} color="#FFFFFF" />
        )}
      </TouchableOpacity>

      <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={onNext} activeOpacity={0.8}>
        <ChevronRight size={20} color="#181615" />
      </TouchableOpacity>
    </View>
  </View>
);

