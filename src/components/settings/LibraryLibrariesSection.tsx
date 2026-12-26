import { useTranslation } from 'react-i18next';
import { Landmark } from 'lucide-react';
import { Select, SettingRow, PanelSection } from '../ui';
import { SIZE_POLICIES, type NetworkSettings, type SizePolicy } from '../../services/downloadSettingsService';

/**
 * Una riga per biblioteca: il ritmo con cui la si interroga e il modo in cui le
 * si chiedono le immagini. Sono due scelte diverse di proposito — due
 * biblioteche possono meritare la stessa prudenza e servire misure diverse.
 */
export function LibraryLibrariesSection({
  settings,
  onChooseProfile,
  onChooseSizePolicy,
}: {
  settings: NetworkSettings;
  onChooseProfile: (libraryKey: string, profileId: string) => void;
  onChooseSizePolicy: (libraryKey: string, policy: SizePolicy) => void;
}) {
  const { t } = useTranslation();

  return (
    <PanelSection icon={Landmark} label={t('settings.network.libraries')}>
      <div className="divide-y divide-rule border-b border-rule">
        {settings.libraries.map((library) => (
          <SettingRow
            key={library.key}
            label={library.label}
            hint={t(`settings.network.sizePolicyHint.${library.key === 'gallica' ? 'gallica' : library.sizePolicy}`)}
          >
            <div className="flex shrink-0 items-center gap-2">
              <Select
                value={library.profileId}
                onChange={(value) => onChooseProfile(library.key, value)}
                ariaLabel={`${library.label} · ${t('settings.network.rhythm')}`}
                size="md"
                options={settings.profiles.map((profile) => ({
                  value: profile.id,
                  label: profile.name,
                }))}
              />
              <Select
                value={library.key === 'gallica' ? 'auto' : library.sizePolicy}
                disabled={library.key === 'gallica'}
                onChange={(value) => onChooseSizePolicy(library.key, value as SizePolicy)}
                ariaLabel={`${library.label} · ${t('settings.network.imageRequestMode')}`}
                size="md"
                options={SIZE_POLICIES.map((policy) => ({
                  value: policy,
                  label: t(`settings.network.sizePolicy.${policy}`),
                }))}
              />
            </div>
          </SettingRow>
        ))}
      </div>
    </PanelSection>
  );
}
