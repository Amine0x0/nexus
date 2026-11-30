import { useTranslation } from 'react-i18next';

export function MyHelpAndDocumentation() {
    const { t } = useTranslation();

    const faqs = [
        {
            q: t('help.faq.2fa.q', 'How do I enable 2FA?'),
            a: t('help.faq.2fa.a', 'Go to Settings and enable two-factor authentication. You will need an authenticator app.'),
        },
        {
            q: t('help.faq.csv.q', 'How do I import or export my schedule?'),
            a: t('help.faq.csv.a', 'On the Schedule page, use the import button to upload a CSV or the export button to download your tasks.'),
        },
        {
            q: t('help.faq.ai.q', 'The AI is not responding.'),
            a: t('help.faq.ai.a', 'The AI depends on an external provider and can be briefly unavailable. Wait a moment and try again.'),
        },
        {
            q: t('help.faq.language.q', 'How do I change the language or theme?'),
            a: t('help.faq.language.a', 'Go to Settings. English, French and Arabic are supported.'),
        },
        {
            q: t('help.faq.data.q', 'How do I export or delete my data?'),
            a: t('help.faq.data.a', 'Open Privacy & Data to export your data or delete your account. Deletion is permanent.'),
        },
    ];

    return (
        <div className="p-8 max-w-3xl mx-auto flex flex-col gap-6">
            <h1 className="text-2xl font-bold text-text-main capitalize">
                {t('unassigned.helpAndDocs', 'Help & Documentation')}
            </h1>
            <div className="flex flex-col gap-2">
                {faqs.map((f, i) => (
                    <details key={i} className="rounded-lg border border-border p-4">
                        <summary className="cursor-pointer font-medium text-text-main">{f.q}</summary>
                        <p className="mt-2 text-sm text-text-muted">{f.a}</p>
                    </details>
                ))}
            </div>
        </div>
    );
}