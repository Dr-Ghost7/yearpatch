"use client";

import React from "react";
import {
  BookOpen,
  Clapperboard,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Droplets,
  Gamepad2,
  Headphones,
  Music,
  Snowflake,
  Sparkles,
  Sun,
  Tv,
  Wind,
} from "lucide-react";
import type { MediaType, WeatherId } from "@/types/journal";

export function WeatherIcon({
  weather,
  className = "w-3.5 h-3.5",
  strokeWidth = 2.1,
}: {
  weather: WeatherId;
  className?: string;
  strokeWidth?: number;
}) {
  switch (weather) {
    case "sunny":
      return <Sun className={className} strokeWidth={strokeWidth} />;
    case "cloudy":
      return <Cloud className={className} strokeWidth={strokeWidth} />;
    case "rain":
      return <CloudRain className={className} strokeWidth={strokeWidth} />;
    case "storm":
      return <CloudLightning className={className} strokeWidth={strokeWidth} />;
    case "cold":
      return <Snowflake className={className} strokeWidth={strokeWidth} />;
    case "humid":
      return <Droplets className={className} strokeWidth={strokeWidth} />;
  }
}

export function MediaTypeIcon({
  type,
  className = "w-3.5 h-3.5",
  strokeWidth = 2.1,
}: {
  type: MediaType;
  className?: string;
  strokeWidth?: number;
}) {
  switch (type) {
    case "movie":
      return <Clapperboard className={className} strokeWidth={strokeWidth} />;
    case "series":
      return <Tv className={className} strokeWidth={strokeWidth} />;
    case "anime":
      return <Sparkles className={className} strokeWidth={strokeWidth} />;
    case "podcast":
      return <Headphones className={className} strokeWidth={strokeWidth} />;
    case "book":
      return <BookOpen className={className} strokeWidth={strokeWidth} />;
    case "game":
      return <Gamepad2 className={className} strokeWidth={strokeWidth} />;
    case "event":
      return <Music className={className} strokeWidth={strokeWidth} />;
    case "trip":
      return <Compass className={className} strokeWidth={strokeWidth} />;
    case "other":
      return <Wind className={className} strokeWidth={strokeWidth} />;
  }
}

export function BatteryFillIcon({
  level,
  className = "w-5 h-3",
}: {
  level: 1 | 2 | 3 | 4 | 5;
  className?: string;
}) {
  const fillColors = ["#D97757", "#E49A5A", "#E3BA58", "#8AB17D", "#5E9B76"];
  const color = fillColors[level - 1];
  return (
    <svg viewBox="0 0 28 14" className={className} aria-label={`Energy ${level} of 5`}>
      <rect
        x="1"
        y="2"
        width="23"
        height="10"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <rect x="24.5" y="4.5" width="2.2" height="5" rx="0.8" fill="currentColor" />
      {Array.from({ length: level }, (_, idx) => (
        <rect
          key={idx}
          x={3 + idx * 4}
          y={4}
          width="3"
          height="6"
          rx="0.6"
          fill={color}
        />
      ))}
    </svg>
  );
}

export function StickerArtwork({
  stickerId,
  color,
  imageSrc,
  name,
}: {
  stickerId: string;
  color: string;
  imageSrc?: string;
  name?: string;
}) {
  if (imageSrc) {
    return (
      <div className="relative w-11 h-11 shrink-0 pointer-events-none">
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-sm">
          <circle cx="24" cy="24" r="21" fill="#FFFDF7" stroke="#E0D5BE" strokeWidth="1.5" />
          <circle
            cx="24"
            cy="24"
            r="17"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={name ?? "Sticker"}
          className="absolute inset-[15%] w-[70%] h-[70%] object-contain"
        />
      </div>
    );
  }

  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11 drop-shadow-sm pointer-events-none">
      <circle cx="24" cy="24" r="21" fill="#FFFDF7" stroke="#E0D5BE" strokeWidth="1.5" />
      <circle
        cx="24"
        cy="24"
        r="17"
        fill={color}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      {stickerId === "sticker-first-day" && (
        <path
          d="M24 12 L27 20 L35 21 L29 26 L31 34 L24 30 L17 34 L19 26 L13 21 L21 20 Z"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
      {stickerId === "sticker-coffee" && (
        <g stroke="#2F261E" strokeWidth="1.4" strokeLinecap="round">
          <path d="M16 21 H30 V29 A5 5 0 0 1 16 29 Z" fill={color} />
          <path d="M30 22.5 H33 A2 2 0 0 1 33 26.5 H30" fill="none" />
          <path d="M21 15 Q22 17 21 19 M25 14 Q26 16 25 18" fill="none" />
        </g>
      )}
      {stickerId === "sticker-heart-stamp" && (
        <path
          d="M24 33 C17 28 14 24 14 19.5 A5 5 0 0 1 24 18 A5 5 0 0 1 34 19.5 C34 24 31 28 24 33 Z"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
      {stickerId === "sticker-paper-plane" && (
        <g stroke="#2F261E" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M13 24 L34 15 L27 33 L22 26 Z" fill={color} />
          <path d="M22 26 L34 15" fill="none" />
        </g>
      )}
      {stickerId === "sticker-music-note" && (
        <g stroke="#2F261E" strokeWidth="1.5" strokeLinecap="round">
          <path d="M21 30 V17 L32 15 V27" fill="none" />
          <circle cx="18.5" cy="30.5" r="3" fill={color} />
          <circle cx="29.5" cy="27.5" r="3" fill={color} />
        </g>
      )}
      {stickerId === "sticker-first-pixel" && (
        <rect
          x="16"
          y="16"
          width="16"
          height="16"
          rx="3"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.5"
        />
      )}
      {stickerId === "sticker-three-streak" && (
        <path
          d="M26 12 L17 26 H24 L22 36 L31 22 H24 Z"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
      {stickerId === "sticker-first-week" && (
        <g stroke="#2F261E" strokeWidth="1.4" fill={color}>
          <circle cx="17" cy="24" r="3" />
          <circle cx="24" cy="18" r="3" />
          <circle cx="31" cy="24" r="3" />
          <circle cx="24" cy="30" r="3" />
        </g>
      )}
      {stickerId === "sticker-half-month" && (
        <circle
          cx="24"
          cy="24"
          r="9"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.4"
        />
      )}
      {stickerId === "sticker-first-month" && (
        <path
          d="M27 14 A10 10 0 1 0 34 31 A8 8 0 1 1 27 14 Z"
          fill={color}
          stroke="#2F261E"
          strokeWidth="1.4"
        />
      )}
      {stickerId === "sticker-sky-watcher" && (
        <g stroke="#2F261E" strokeWidth="1.4">
          <circle cx="20" cy="20" r="4" fill="#F4A261" />
          <path
            d="M19 30 H32 A4 4 0 0 0 32 22 A5.5 5.5 0 0 0 21 21 A4.5 4.5 0 0 0 19 30 Z"
            fill={color}
          />
        </g>
      )}
      {stickerId === "sticker-rainy-cozy" && (
        <g stroke="#2F261E" strokeWidth="1.4" strokeLinecap="round">
          <path d="M16 22 H31 V28 A6 6 0 0 1 16 28 Z" fill={color} />
          <path d="M31 23.5 H34 A2.5 2.5 0 0 1 34 28.5 H31" fill="none" />
          <path d="M20 15 Q21 17 20 19 M26 14 Q27 16 26 18" fill="none" />
        </g>
      )}
      {stickerId === "sticker-media-buff" && (
        <g stroke="#2F261E" strokeWidth="1.4">
          <rect x="14" y="16" width="20" height="16" rx="2" fill={color} />
          <path d="M21 20 L29 24 L21 28 Z" fill="#FFFDF7" />
        </g>
      )}
      {stickerId === "sticker-note-keeper" && (
        <g stroke="#2F261E" strokeWidth="1.4" strokeLinecap="round">
          <path d="M16 32 L20 20 L31 14 L34 17 L23 28 Z" fill={color} />
          <line x1="15" y1="34" x2="32" y2="34" />
        </g>
      )}
      {stickerId === "sticker-weekend" && (
        <g stroke="#2F261E" strokeWidth="1.4" strokeLinecap="round">
          <path d="M24 34 V24" />
          <path d="M24 25 C19 25 16 21 16 17 C20 17 23 20 24 25 Z" fill={color} />
          <path d="M24 23 C29 23 32 19 32 15 C28 15 25 18 24 23 Z" fill={color} />
        </g>
      )}
      {stickerId === "sticker-palette" && (
        <g stroke="#2F261E" strokeWidth="1.2">
          <circle cx="19" cy="20" r="3.5" fill="#F4A261" />
          <circle cx="29" cy="20" r="3.5" fill="#8AB17D" />
          <circle cx="19" cy="29" r="3.5" fill="#6C8EAD" />
          <circle cx="29" cy="29" r="3.5" fill="#E07A8B" />
        </g>
      )}
      {stickerId === "sticker-cover-artist" && (
        <path
          d="M14 27 Q20 15 24 24 T34 19"
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}
      {stickerId === "sticker-rainbow" && (
        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path d="M13 29 A11 11 0 0 1 35 29" stroke="#E07A8B" />
          <path d="M16.5 29 A7.5 7.5 0 0 1 31.5 29" stroke="#F4A261" />
          <path d="M20 29 A4 4 0 0 1 28 29" stroke="#8AB17D" />
        </g>
      )}
    </svg>
  );
}
