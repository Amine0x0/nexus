import { useTranslation } from 'react-i18next';

export function MyNotFound() {
    const { t } = useTranslation();
    return (
        <section className="page flex flex-col items-center justify-center min-h-[50vh] p-8 text-center">
            <h2 className="page-title text-2xl font-bold text-text-main">
                {t('unassigned.pageNotFound', '404 - Page Not Found')}
            </h2>
        </section>
    );
}
