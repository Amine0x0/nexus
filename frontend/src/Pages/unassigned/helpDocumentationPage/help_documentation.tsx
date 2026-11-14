import { useTranslation } from 'react-i18next';

export function MyHelpAndDocumentation() {
    const { t } = useTranslation();
    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold text-text-main capitalize">
                {t('unassigned.helpAndDocs', 'Help & Documentation')}
            </h1>
        </div>
    );
}
