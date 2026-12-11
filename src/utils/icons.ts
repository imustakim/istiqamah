import React from 'react';
import {
  Moon, Sun, BookOpen, Sparkles, Droplets, Dumbbell, Footprints,
  BookMarked, Zap, BedDouble, Apple, PenTool, Code, Heart,
  Trophy, Flame, Compass, Coffee, Shield, Target, Smile,
  Star, Activity, Award, Check, Clock, CheckCircle2,
  AlertCircle, LucideProps
} from 'lucide-react';

export const ICON_MAP: Record<string, React.FC<LucideProps>> = {
  Moon, Sun, BookOpen, Sparkles, Droplets, Dumbbell, Footprints,
  BookMarked, Zap, BedDouble, Apple, PenTool, Code, Heart,
  Trophy, Flame, Compass, Coffee, Shield, Target, Smile,
  Star, Activity, Award, Check, Clock, CheckCircle2,
  AlertCircle
};

export const AVAILABLE_ICONS = Object.keys(ICON_MAP).filter(
  name => !['Check', 'Clock', 'CheckCircle2', 'AlertCircle'].includes(name)
);
