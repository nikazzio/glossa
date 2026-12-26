import type { TFunction } from 'i18next';

/** Il nome di un comando, con il motivo quando non si può usare. */
export function commandTitle(t: TFunction, command: string, reason: string | null): string {
  return reason ? t('transcription.commandBlocked', { command, reason }) : command;
}
