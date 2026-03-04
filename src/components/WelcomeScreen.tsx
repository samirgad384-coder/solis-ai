import React, { useState, useEffect } from 'react';
import { SolisAvatar } from './SolisAvatar';
import { useI18n } from '../i18n';

interface WelcomeScreenProps {
  onSuggestionClick?: (suggestion: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = () => {
  const { t } = useI18n();
  const [greeting, setGreeting] = useState(t('welcomeGoodDay'));

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      setGreeting(t('welcomeGoodMorning'));
    } else if (hour >= 12 && hour < 17) {
      setGreeting(t('welcomeGoodAfternoon'));
    } else if (hour >= 17 && hour < 22) {
      setGreeting(t('welcomeGoodEvening'));
    } else {
      setGreeting(t('welcomeGoodNight'));
    }
  }, [t]);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative z-10">
      {/* Empty conversation workspace - elegant welcome section */}
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center text-center">
          
          <div className="mb-6">
            <SolisAvatar size="lg" mood="idle" />
          </div>

          {/* Greeting Headline */}
          <div className="space-y-2 mb-6">
            <h2 className="text-[20px] md:text-[22px] font-display font-medium text-[hsl(var(--foreground-muted))] tracking-tight opacity-90">
              {greeting},
            </h2>
            <h1 className="text-[28px] md:text-[34px] font-display font-semibold text-[hsl(var(--foreground))] tracking-tight leading-tight">
              {t('welcomeHeadline')}
            </h1>
          </div>

          {/* Subtle Subtext */}
          <p className="text-[15px] md:text-[16px] text-[hsl(var(--foreground-muted))] font-medium tracking-wide">
            {t('welcomeSubtext')}
          </p>
        </div>
      </div>
    </div>
  );
};
